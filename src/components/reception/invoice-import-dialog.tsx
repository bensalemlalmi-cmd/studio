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
import type { SupplierInvoice, SupplierInvoiceItem } from '@/lib/types';
import { useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection } from 'firebase/firestore';

interface ParsedInvoice {
    supplierName: string;
    invoiceNumber: string;
    invoiceDate: Date;
    items: Omit<SupplierInvoiceItem, 'id' | 'receptionHistory'>[];
}

interface InvoiceImportDialogProps {
    warehouseId: string;
    onImportSuccess: () => void;
}

export function InvoiceImportDialog({ warehouseId, onImportSuccess }: InvoiceImportDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [parsedData, setParsedData] = useState<ParsedInvoice | null>(null);
    const [fileName, setFileName] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isParsing, setIsParsing] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    const resetState = () => {
        setStep(1);
        setParsedData(null);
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
                const xlsx = await import('xlsx');
                const data = e.target?.result;
                const workbook = xlsx.read(data, { type: 'binary', cellDates: true });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = xlsx.utils.sheet_to_json(worksheet) as any[];

                if (json.length === 0) {
                    throw new Error(t('import.noValidItems'));
                }

                const requiredHeaders = ['supplierName', 'invoiceNumber', 'invoiceDate', 'itemName', 'category', 'quantity', 'unit', 'unitPrice'];
                const fileHeaders = Object.keys(json[0] || {}).map(h => h.trim());
                const missingHeaders = requiredHeaders.filter(h => !fileHeaders.includes(h));

                if (missingHeaders.length > 0) {
                    throw new Error(`${t('import.missingHeaders')} ${missingHeaders.join(', ')}`);
                }

                const firstRow = json[0];
                const invoiceDate = firstRow.invoiceDate instanceof Date ? firstRow.invoiceDate : new Date(firstRow.invoiceDate);

                if (!firstRow.supplierName || !firstRow.invoiceNumber || isNaN(invoiceDate.getTime())) {
                    throw new Error(t('importInvoice.noHeaderError'));
                }
                
                const invoiceInfo: ParsedInvoice = {
                    supplierName: String(firstRow.supplierName),
                    invoiceNumber: String(firstRow.invoiceNumber),
                    invoiceDate: invoiceDate,
                    items: json.map(row => ({
                        itemName: String(row.itemName || ''),
                        category: String(row.category || 'Non classé'),
                        reference: String(row.reference || ''),
                        quantity: Number(row.quantity || 0),
                        unit: String(row.unit || 'Pièce'),
                        unitPrice: Number(row.unitPrice || 0),
                        minStock: row.min_stock ? Number(row.min_stock) : undefined,
                    })).filter(item => item.itemName && item.quantity > 0)
                };

                if (invoiceInfo.items.length === 0) {
                    throw new Error(t('import.noValidItems'));
                }
                
                setParsedData(invoiceInfo);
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
        if (!firestore || !parsedData) return;

        setIsImporting(true);
        try {
            const newInvoice: Omit<SupplierInvoice, 'id'> = {
                ...parsedData,
                warehouseId: warehouseId,
                status: 'pending-reception',
                items: parsedData.items.map(item => ({
                    ...item,
                    id: String(Date.now() + Math.random()),
                    receptionHistory: [],
                }))
            };

            const invoicesCollection = collection(firestore, 'supplierInvoices');
            await addDocumentNonBlocking(invoicesCollection, newInvoice);

            toast({
                title: t('importInvoice.success_title'),
                description: t('importInvoice.success_desc'),
            });
            onImportSuccess();
            setOpen(false);
        } catch (e: any) {
            toast({
                variant: 'destructive',
                title: t('importInvoice.error_title'),
                description: e.message || "An unknown error occurred.",
            });
        } finally {
            setIsImporting(false);
        }
    };

    const handleDownloadTemplate = async () => {
        const xlsx = await import('xlsx');
        const exampleData = [{
            supplierName: "Fournisseur A",
            invoiceNumber: "FA-2024-001",
            invoiceDate: "2024-07-30",
            itemName: "Huile Moteur 15W40",
            category: "Lubrifiants",
            reference: "LUB-005",
            quantity: 50,
            unit: "Litre",
            unitPrice: 450.00,
            min_stock: 15
        }];
        const ws = xlsx.utils.json_to_sheet(exampleData);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, "Facture");
        xlsx.writeFile(wb, "template_facture_fournisseur.xlsx");
    };

    return (
        <Dialog open={open} onOpenChange={(isOpen) => {
            setOpen(isOpen);
            if (!isOpen) {
                resetState();
            }
        }}>
            <DialogTrigger asChild>
                <Button variant="outline">
                    {t('reception.importInvoice')}
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>{t('importInvoice.title')}</DialogTitle>
                    <DialogDescription>{t('importInvoice.description')}</DialogDescription>
                </DialogHeader>

                {step === 1 && (
                    <div className="py-8">
                         <div 
                            className="flex flex-col items-center justify-center w-full p-8 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50"
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                            onClick={() => document.getElementById('invoice-file-upload')?.click()}
                        >
                            {isParsing ? (
                                <><Loader2 className="h-10 w-10 text-primary animate-spin" /><p className="mt-4 text-sm text-muted-foreground">{t('import.parsing')}</p></>
                            ) : (
                                <><UploadCloud className="h-10 w-10 text-muted-foreground" /><p className="mt-4 text-sm text-muted-foreground">{t('import.dropzone')}</p><p className="text-xs text-muted-foreground">{t('import.fileTypes')}</p></>
                            )}
                        </div>
                        <Input id="invoice-file-upload" type="file" className="hidden" onChange={handleFileChange} accept=".xlsx, .xls, .csv" />

                        {error && <Alert variant="destructive" className="mt-4"><AlertTitle>{t('importInvoice.error_title')}</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                        
                        <Alert className="mt-4">
                            <Info className="h-4 w-4" />
                            <AlertTitle>{t('import.instructions_title')}</AlertTitle>
                            <AlertDescription>
                                <p>{t('import.instructions_desc_template')}</p>
                                <Button variant="link" onClick={handleDownloadTemplate} className="p-0 h-auto font-semibold text-base mt-2 mb-2">
                                    <Download className="mr-2 h-4 w-4" />
                                    {t('importInvoice.downloadTemplate')}
                                </Button>
                                <p className="text-xs">{t('importInvoice.requiredHeaders_desc')}</p>
                            </AlertDescription>
                        </Alert>
                    </div>
                )}

                {step === 2 && parsedData && (
                    <div>
                        <h3 className="text-lg font-semibold">{t('importInvoice.step2Title')}</h3>
                        <p className="text-sm text-muted-foreground mb-4">{t('importInvoice.step2Description')}</p>
                        
                        <div className="grid grid-cols-3 gap-4 mb-4 p-4 border rounded-lg">
                            <div><span className="font-semibold">{t('importInvoice.supplier')}:</span> {parsedData.supplierName}</div>
                            <div><span className="font-semibold">{t('importInvoice.invoiceNumber')}:</span> {parsedData.invoiceNumber}</div>
                            <div><span className="font-semibold">{t('importInvoice.invoiceDate')}:</span> {parsedData.invoiceDate.toLocaleDateString()}</div>
                            <div><span className="font-semibold">{t('importInvoice.itemCount')}:</span> {parsedData.items.length}</div>
                        </div>

                        <ScrollArea className="h-64 w-full border rounded-md">
                            <Table>
                                <TableHeader><TableRow><TableHead>Item Name</TableHead><TableHead>Quantity</TableHead><TableHead>Unit</TableHead><TableHead>Unit Price</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {parsedData.items.map((item, index) => (
                                        <TableRow key={index}><TableCell>{item.itemName}</TableCell><TableCell>{item.quantity}</TableCell><TableCell>{item.unit}</TableCell><TableCell>{item.unitPrice}</TableCell></TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </ScrollArea>

                        <DialogFooter className="mt-6">
                            <Button variant="outline" onClick={resetState}>{t('warehouse.cancel')}</Button>
                            <Button onClick={handleConfirmImport} disabled={isImporting}>
                                {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                                {isImporting ? t('importInvoice.importingButton') : t('importInvoice.confirmButton')}
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
