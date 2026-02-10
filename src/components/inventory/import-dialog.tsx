'use client';

import React, { useState, useCallback } from 'react';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { UploadCloud, Loader2, CheckCircle, Info, Download } from 'lucide-react';
import type { InventoryItem, Unit } from '@/lib/types';
import { useFirestore } from '@/firebase';
import { collection, doc, writeBatch } from 'firebase/firestore';
import * as xlsx from 'xlsx';

type ParsedItem = Omit<InventoryItem, 'id' | 'entryDate' | 'warehouse'>;

interface ImportDialogProps {
    warehouseName: string;
    onImportSuccess: () => void;
    units: Unit[];
}

const normalize = (str: string): string => {
  if (!str) return '';
  return str.trim().charAt(0).toUpperCase() + str.trim().slice(1).toLowerCase();
};

export function ImportDialog({ warehouseName, onImportSuccess, units }: ImportDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [parsedData, setParsedData] = useState<ParsedItem[]>([]);
    const [fileName, setFileName] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isParsing, setIsParsing] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    const resetState = () => {
        setStep(1);
        setParsedData([]);
        setFileName('');
        setError(null);
        setIsParsing(false);
        setIsImporting(false);
    };

    const handleFile = useCallback((file: File) => {
        if (!file) return;

        if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls') && !file.name.endsWith('.csv')) {
            setError(t('import.fileError'));
            return;
        }

        setIsParsing(true);
        setError(null);
        setFileName(file.name);

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = e.target?.result;
                const workbook = xlsx.read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = xlsx.utils.sheet_to_json(worksheet) as any[];

                const requiredHeaders = ['item_name', 'category', 'qty', 'pmp', 'unit', 'min_stock'];
                const fileHeaders = Object.keys(json[0] || {}).map(h => h.trim().toLowerCase());
                const missingHeaders = requiredHeaders.filter(h => !fileHeaders.includes(h));

                if (missingHeaders.length > 0) {
                     throw new Error(`${t('import.missingHeaders')} ${missingHeaders.join(', ')}`);
                }

                const mappedData: ParsedItem[] = json.map(row => ({
                    itemName: normalize(String(row.item_name || '')),
                    brand: row.brand ? normalize(String(row.brand)) : '',
                    category: normalize(String(row.category || 'Non catégorisé')),
                    ref: String(row.ref || ''),
                    barcode: String(row.barcode || `BC${Date.now()}${Math.random()}`),
                    qty: Number(row.qty || 0),
                    pmp: Number(row.pmp || 0),
                    supplier: String(row.supplier || ''),
                    minStock: Number(row.min_stock || 10),
                    unit: String(row.unit || 'Pièce'),
                    notes: String(row.notes || ''),
                    imagePath: String(row.image_path || ''),
                    imageHint: String(row.image_hint || '')
                })).filter(item => item.itemName);

                if (mappedData.length === 0) {
                    throw new Error(t('import.noValidItems'));
                }
                
                setParsedData(mappedData);
                setStep(2);
            } catch (err: any) {
                setError(err.message || t('import.parseError'));
            } finally {
                setIsParsing(false);
            }
        };
        reader.onerror = () => {
             setError(t('import.fileReadError'));
             setIsParsing(false);
        }
        reader.readAsBinaryString(file);
    }, [t]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            handleFile(e.target.files[0]);
        }
    };
    
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleConfirmImport = async () => {
        if (!firestore) {
             toast({
                variant: 'destructive',
                title: t('import.error_title'),
                description: "Firestore is not available. Please try again.",
            });
            return;
        }
        setIsImporting(true);
        
        try {
            const batch = writeBatch(firestore);

            // Handle Units
            const existingUnitNames = new Set(units.map(u => u.name.toLowerCase()));
            const importedUnits = new Set(parsedData.map(item => item.unit));

            importedUnits.forEach(unitName => {
                if (unitName && !existingUnitNames.has(unitName.toLowerCase())) {
                    const newUnitRef = doc(collection(firestore, 'units'));
                    batch.set(newUnitRef, { name: unitName });
                    existingUnitNames.add(unitName.toLowerCase()); // Avoid adding duplicates from same file
                }
            });

            // Handle Inventory Items
            const inventoryCollection = collection(firestore, 'inventoryItems');

            parsedData.forEach(item => {
                const itemDocRef = doc(inventoryCollection);
                const dataToSave = {
                    ...item,
                    warehouse: warehouseName,
                    entryDate: new Date().toISOString(),
                };
                batch.set(itemDocRef, dataToSave);
            });

            await batch.commit();

            toast({
                title: t('import.success_title'),
                description: `${parsedData.length} articles importés avec succès.`,
            });
            onImportSuccess();
            setOpen(false);
        } catch (error: any) {
            console.error("Import error:", error);
            toast({
                variant: 'destructive',
                title: t('import.error_title'),
                description: error.message || "Une erreur est survenue lors de l'importation.",
            });
        } finally {
            setIsImporting(false);
        }
    };

    const handleDownloadTemplate = () => {
        const exampleData = [
            {
                item_name: "Filtre à air",
                brand: "Bosch",
                category: "Filtres",
                ref: "LAISSER VIDE (auto)",
                barcode: "LAISSER VIDE (auto)",
                qty: 50,
                pmp: 850.50,
                supplier: "Fournisseur A",
                min_stock: 10,
                unit: "Pièce",
                notes: "Filtre à air pour modèle XYZ",
                image_path: "",
                image_hint: ""
            },
            {
                item_name: "Huile Moteur",
                brand: "10W40",
                category: "Lubrifiants",
                ref: "LAISSER VIDE (auto)",
                barcode: "LAISSER VIDE (auto)",
                qty: 100,
                pmp: 3200.00,
                supplier: "Fournisseur B",
                min_stock: 20,
                unit: "Litre",
                notes: "Huile semi-synthétique pour moteurs essence",
                image_path: "",
                image_hint: ""
            }
        ];

        const ws = xlsx.utils.json_to_sheet(exampleData);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, "Articles");
        xlsx.writeFile(wb, "template_import_articles.xlsx");
    };

    const headers: (keyof ParsedItem | 'brand')[] = ['itemName', 'brand', 'category', 'qty', 'pmp', 'unit', 'minStock', 'supplier', 'barcode'];
    const headerDisplay: Record<string, string> = {
      itemName: 'item_name',
      brand: 'brand',
      category: 'category',
      qty: 'qty',
      pmp: 'pmp',
      unit: 'unit',
      minStock: 'min_stock',
      supplier: 'supplier',
      barcode: 'barcode'
    };
    const requiredHeaders = ['item_name', 'category', 'qty', 'pmp', 'unit', 'min_stock'];

    return (
        <Dialog open={open} onOpenChange={(isOpen) => {
            setOpen(isOpen);
            if (!isOpen) {
                resetState();
            }
        }}>
            <DialogTrigger asChild>
                <Button variant="outline">
                    {t('import.button')}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>{t('import.title')}</DialogTitle>
                    <DialogDescription>{t('import.description')}</DialogDescription>
                </DialogHeader>

                {step === 1 && (
                    <div className="py-8">
                         <div 
                            className="flex flex-col items-center justify-center w-full p-8 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50"
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                            onClick={() => document.getElementById('file-upload')?.click()}
                        >
                            {isParsing ? (
                                <>
                                    <Loader2 className="h-10 w-10 text-primary animate-spin" />
                                    <p className="mt-4 text-sm text-muted-foreground">{t('import.parsing')}</p>
                                </>
                            ) : (
                                <>
                                    <UploadCloud className="h-10 w-10 text-muted-foreground" />
                                    <p className="mt-4 text-sm text-muted-foreground">{t('import.dropzone')}</p>
                                    <p className="text-xs text-muted-foreground">{t('import.fileTypes')}</p>
                                </>
                            )}
                        </div>
                        <Input id="file-upload" type="file" className="hidden" onChange={handleFileChange} accept=".xlsx, .xls, .csv" />

                        {error && (
                            <Alert variant="destructive" className="mt-4">
                                <AlertTitle>{t('import.error_title')}</AlertTitle>
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}
                        <Alert className="mt-4">
                            <Info className="h-4 w-4" />
                            <AlertTitle>{t('import.instructions_title')}</AlertTitle>
                            <AlertDescription>
                                <p>{t('import.instructions_desc_template')}</p>
                                <Button variant="link" onClick={handleDownloadTemplate} className="p-0 h-auto font-semibold text-base mt-2 mb-2">
                                    <Download className="mr-2 h-4 w-4" />
                                    {t('import.downloadTemplate')}
                                </Button>
                                <p className="text-xs">{t('import.requiredHeaders_desc')}</p>
                                <code className="block bg-muted p-2 rounded-md text-xs mt-2 font-mono">{requiredHeaders.join(', ')}</code>
                            </AlertDescription>
                        </Alert>
                    </div>
                )}

                {step === 2 && (
                    <div>
                        <h3 className="text-lg font-semibold">{t('import.step2Title')}</h3>
                        <p className="text-sm text-muted-foreground mb-4">{t('import.step2Description')}</p>
                        
                        <ScrollArea className="h-64 w-full border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        {headers.map(h => <TableHead key={h}>{headerDisplay[h]}</TableHead>)}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {parsedData.slice(0, 10).map((item, index) => (
                                        <TableRow key={index}>
                                            {headers.map(h => <TableCell key={h}>{String((item as any)[h] ?? '')}</TableCell>)}
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </ScrollArea>

                        <DialogFooter className="mt-6">
                            <Button variant="outline" onClick={resetState}>{t('warehouse.cancel')}</Button>
                            <Button onClick={handleConfirmImport} disabled={isImporting}>
                                {isImporting ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <CheckCircle className="mr-2 h-4 w-4" />
                                )}
                                {isImporting ? t('import.importingButton') : `${t('import.confirmButton')} (${parsedData.length})`}
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
