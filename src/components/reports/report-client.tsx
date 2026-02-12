'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/context/language-provider';
import { type DateRange } from 'react-day-picker';
import { addDays, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Calendar as CalendarIcon, FileText, Printer, Loader2, FileDown } from 'lucide-react';
import type { InventoryItem, Report, Vehicle, Beneficiary, DeliveryNote, ConsumptionReportItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { ReportPreview } from '@/components/reports/report-preview';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import * as xlsx from 'xlsx';

function ReportSkeleton() {
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-4 w-3/4 mt-2" />
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-24" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-20" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-20" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </div>
                    <div className="flex justify-end mt-4">
                        <Skeleton className="h-10 w-44" />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

interface ReportClientProps {
    warehouseName: string;
    warehouseId: string;
}

export function ReportClient({ warehouseName, warehouseId }: ReportClientProps) {
    const { t, language } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const [date, setDate] = useState<DateRange | undefined>();
    const [filterType, setFilterType] = useState<'warehouse' | 'vehicle' | 'item' | 'beneficiary'>('warehouse');
    const [filterValue, setFilterValue] = useState<string>('');
    const [report, setReport] = useState<Report | null>(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [showPrices, setShowPrices] = useState(true);
    
    // Data fetching
    const inventoryQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
    }, [firestore, user, warehouseName]);

    const vehiclesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'vehicles');
    }, [firestore, user]);

    const beneficiariesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'beneficiaries');
    }, [firestore, user]);

    const { data: inventoryItemsData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);
    const { data: vehiclesData, isLoading: vehiclesLoading, error: vehiclesError } = useCollection<Vehicle>(vehiclesQuery);
    const { data: beneficiariesData, isLoading: beneficiariesLoading, error: beneficiariesError } = useCollection<Beneficiary>(beneficiariesQuery);

    const inventoryItems = inventoryItemsData || [];
    const vehicles = vehiclesData || [];
    const beneficiaries = beneficiariesData || [];
    const isLoading = isUserLoading || inventoryLoading || vehiclesLoading || beneficiariesLoading;
    
    useEffect(() => {
        // Set initial date range only on client to avoid hydration mismatch
        setDate({
            from: addDays(new Date(), -30),
            to: new Date(),
        })
    }, []);
    
    useEffect(() => {
        if (inventoryError) toast({ variant: 'destructive', title: 'Error', description: inventoryError.message });
        if (vehiclesError) toast({ variant: 'destructive', title: 'Error', description: vehiclesError.message });
        if (beneficiariesError) toast({ variant: 'destructive', title: 'Error', description: beneficiariesError.message });
    }, [inventoryError, vehiclesError, beneficiariesError, toast]);
    
    // Reset filter value when type changes
    useEffect(() => {
        setFilterValue('');
    }, [filterType]);
    
    const getFilterTypeTranslation = () => {
        switch (filterType) {
            case 'item': return t('reports.filterItem');
            case 'vehicle': return t('reports.filterVehicle');
            case 'beneficiary': return t('reports.filterBeneficiary');
            default: return t('reports.filterWarehouse');
        }
    }

    const handleExportToExcel = () => {
        if (!report) return;

        const headers = [
            t('deliveryNote.designation'),
            t('warehouse.quantity'),
            ...(showPrices ? ["Prix U. (DA)", "Prix T. (DA)"] : []),
            t('deliveryNote.vehicleReg'),
            t('deliveryNote.beneficiary'),
            "Bon de Sortie",
            "Date Sortie",
        ];

        const data = report.items.map(item => {
            const row: any = {};
            row[t('deliveryNote.designation')] = item.itemName;
            row[t('warehouse.quantity')] = `${item.quantity} ${item.unit}`;
            if (showPrices) {
                row["Prix U. (DA)"] = item.price.toFixed(2);
                row["Prix T. (DA)"] = item.totalPrice.toFixed(2);
            }
            row[t('deliveryNote.vehicleReg')] = item.vehicleRegistration;
            row[t('deliveryNote.beneficiary')] = item.beneficiary;
            row["Bon de Sortie"] = item.deliveryNoteId;
            row["Date Sortie"] = format(new Date(item.deliveryNoteDate), 'dd/MM/yy');
            return row;
        });

        const ws = xlsx.utils.json_to_sheet(data, { header: headers });

        ws['!cols'] = showPrices
            ? [{ wch: 40 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 15 }]
            : [{ wch: 40 }, { wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 15 }];

        const headerRows = [
            ["Rapport de Consommation"],
            [`Magasin: ${report.warehouseName}`],
            [`Période du ${format(report.startDate, 'dd/MM/yyyy')} au ${format(report.endDate, 'dd/MM/yyyy')}`],
            [`Filtré par: ${getFilterTypeTranslation()} - ${report.filter.value}`],
            [],
        ];

        xlsx.utils.sheet_add_aoa(ws, headerRows, { origin: "A1" });
        if (showPrices && report.items.length > 0) {
            xlsx.utils.sheet_add_aoa(ws, [["Total Consommation (DA):", report.totalConsumptionValue.toFixed(2)]], { origin: -1 });
        }

        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, "Rapport");
        xlsx.writeFile(wb, `Rapport_Consommation_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsGenerating(true);
        setReport(null);

        if (!firestore || !date?.from || !date?.to) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: 'Date range is required.' });
            setIsGenerating(false);
            return;
        }

        const formData = new FormData(event.currentTarget);
        const formFilterType = formData.get('filterType') as typeof filterType;
        const formFilterValue = formData.get('filterValue') as string;

        try {
            // Simplified query to only filter by warehouse to avoid composite index
            const notesQuery = query(
                collection(firestore, 'deliveryNotes'),
                where('warehouseId', '==', warehouseId)
            );

            const querySnapshot = await getDocs(notesQuery);
            
            // Perform date and status filtering on the client side
            const deliveryNotes = querySnapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(note => {
                    const typedNote = note as DeliveryNote;

                    const noteDate = (typedNote.date as any)?.toDate ? (typedNote.date as any).toDate() : new Date(typedNote.date);
                    if (!noteDate || noteDate < date.from! || noteDate > date.to!) {
                        return false; // Filter out notes outside the date range
                    }
                    
                    // Filter out cancelled notes
                    return typedNote.status === 'valid' || typedNote.status === 'partially-cancelled';
                }) as DeliveryNote[];

            const consumptionItems: ConsumptionReportItem[] = [];

            deliveryNotes.forEach(note => {
                if (!Array.isArray(note.items)) return;

                if (formFilterType === 'beneficiary' && note.beneficiary !== formFilterValue) {
                    return;
                }

                note.items.forEach(item => {
                    const itemMatchesFilter = (
                        formFilterType === 'warehouse' ||
                        formFilterType === 'beneficiary' ||
                        (formFilterType === 'vehicle' && item.vehicleRegistration === formFilterValue) ||
                        (formFilterType === 'item' && item.inventoryItem.id === formFilterValue)
                    );

                    if (itemMatchesFilter) {
                        consumptionItems.push({
                            itemName: item.inventoryItem.itemName,
                            category: item.inventoryItem.category,
                            quantity: item.quantity,
                            price: item.inventoryItem.pmp,
                            totalPrice: item.quantity * item.inventoryItem.pmp,
                            unit: item.inventoryItem.unit,
                            deliveryNoteId: note.id,
                            deliveryNoteDate: (note.date as any)?.toDate ? (note.date as any).toDate() : new Date(note.date),
                            vehicleRegistration: item.vehicleRegistration,
                            beneficiary: note.beneficiary,
                        });
                    }
                });
            });
            
            const totalConsumptionValue = consumptionItems.reduce((sum, item) => sum + item.totalPrice, 0);

            const newReport: Report = {
                startDate: date.from,
                endDate: date.to,
                warehouseName: warehouseName,
                filter: {
                    type: formFilterType,
                    value: formFilterType === 'warehouse' ? warehouseName : formFilterValue,
                },
                items: consumptionItems,
                totalConsumptionValue,
            };

            setReport(newReport);

        } catch (error: any) {
            console.error("Error generating consumption report:", error);
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: error.message || 'Une erreur est survenue lors de la génération du rapport.' });
        } finally {
            setIsGenerating(false);
        }
    };


    if (isLoading) {
        return <ReportSkeleton />;
    }
    
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>{t('reports.title')}</CardTitle>
                    <CardDescription>{t('reports.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">{t('reports.dateRange')}</label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                    <Button
                                        id="date"
                                        variant={"outline"}
                                        className="w-full justify-start text-left font-normal"
                                        disabled={!date}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {date?.from ? (
                                        date.to ? (
                                            <>
                                            {format(date.from, "LLL dd, y", { locale: language === 'fr' ? fr : undefined })} -{" "}
                                            {format(date.to, "LLL dd, y", { locale: language === 'fr' ? fr : undefined })}
                                            </>
                                        ) : (
                                            format(date.from, "LLL dd, y", { locale: language === 'fr' ? fr : undefined })
                                        )
                                        ) : (
                                        <span>{t('reports.pickDate')}</span>
                                        )}
                                    </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                    <Calendar
                                        initialFocus
                                        mode="range"
                                        defaultMonth={date?.from}
                                        selected={date}
                                        onSelect={setDate}
                                        numberOfMonths={2}
                                    />
                                    </PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="filterType" className="text-sm font-medium">{t('reports.filterBy')}</label>
                                <Select onValueChange={(v) => setFilterType(v as any)} defaultValue={filterType} name="filterType">
                                    <SelectTrigger id="filterType">
                                        <SelectValue placeholder={t('reports.selectFilter')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="warehouse">{t('reports.filterWarehouse')}</SelectItem>
                                        <SelectItem value="vehicle">{t('reports.filterVehicle')}</SelectItem>
                                        <SelectItem value="item">{t('reports.filterItem')}</SelectItem>
                                        <SelectItem value="beneficiary">{t('reports.filterBeneficiary')}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                {filterType === 'vehicle' && (
                                    <Select name="filterValue" onValueChange={setFilterValue} value={filterValue}>
                                        <SelectTrigger><SelectValue placeholder={t('deliveryNote.selectVehicle')} /></SelectTrigger>
                                        <SelectContent>
                                            {vehicles.map(v => (
                                                <SelectItem key={v.id} value={v.registrationNumber}>{v.registrationNumber} ({v.type})</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                                {filterType === 'item' && (
                                    <Select name="filterValue" onValueChange={setFilterValue} value={filterValue}>
                                        <SelectTrigger><SelectValue placeholder={t('reports.selectItem')} /></SelectTrigger>
                                        <SelectContent>
                                            <ScrollArea className="h-60">
                                                {inventoryItems.map(item => (
                                                    <SelectItem key={item.id} value={String(item.id)}>{item.itemName}</SelectItem>
                                                ))}
                                            </ScrollArea>
                                        </SelectContent>
                                    </Select>
                                )}
                                {filterType === 'beneficiary' && (
                                    <Select name="filterValue" onValueChange={setFilterValue} value={filterValue}>
                                        <SelectTrigger><SelectValue placeholder={t('deliveryNote.selectBeneficiary')} /></SelectTrigger>
                                        <SelectContent>
                                            {beneficiaries.map(b => (
                                                <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                                {filterType === 'warehouse' && (
                                     <Input name="filterValue" value={warehouseName} disabled />
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" disabled={isGenerating}>
                                {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
                                {isGenerating ? t('itemForm.generating') : t('reports.generateReport')}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {report && (
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between">
                        <div>
                            <CardTitle>{t('reports.reportTitle')}</CardTitle>
                            <CardDescription>
                                {t('reports.reportFor')} {report.filter.value} {t('reports.reportBetween')} {format(report.startDate, 'P')} {t('reports.and')} {format(report.endDate, 'P')}
                            </CardDescription>
                        </div>
                         <div className="flex items-center gap-2">
                            <Button variant="outline" onClick={handleExportToExcel}>
                                <FileDown className="mr-2 h-4 w-4" />
                                {t('general.exportExcel', 'Exporter Excel')}
                            </Button>
                            <Button variant="outline" onClick={() => setIsPreviewOpen(true)}>
                                <Printer className="mr-2 h-4 w-4" />
                                {t('reports.printPreview')}
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center space-x-2 mb-4">
                            <Checkbox id="show-prices" checked={showPrices} onCheckedChange={(checked) => setShowPrices(Boolean(checked))} />
                            <Label htmlFor="show-prices">{t('general.showPrices')}</Label>
                        </div>
                        <ScrollArea className="h-[400px]">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>{t('deliveryNote.designation')}</TableHead>
                                        <TableHead>{t('warehouse.quantity')}</TableHead>
                                        {showPrices && <TableHead>{t('warehouse.price')} (DA)</TableHead>}
                                        {showPrices && <TableHead>Total (DA)</TableHead>}
                                        <TableHead>{t('deliveryNote.vehicleReg')}</TableHead>
                                        <TableHead>{t('deliveryNote.beneficiary')}</TableHead>
                                        <TableHead>Bon N°</TableHead>
                                        <TableHead>Date Bon</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {report.items.length > 0 ? report.items.map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{item.itemName}</TableCell>
                                            <TableCell>{item.quantity} {item.unit}</TableCell>
                                            {showPrices && <TableCell>{item.price.toFixed(2)}</TableCell>}
                                            {showPrices && <TableCell>{item.totalPrice.toFixed(2)}</TableCell>}
                                            <TableCell>{item.vehicleRegistration}</TableCell>
                                            <TableCell>{item.beneficiary}</TableCell>
                                            <TableCell>{item.deliveryNoteId}</TableCell>
                                            <TableCell>{format(new Date(item.deliveryNoteDate), 'P')}</TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow>
                                            <TableCell colSpan={showPrices ? 8 : 6} className="h-24 text-center">{t('reports.noConsumption')}</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                        {showPrices && 
                            <div className="flex justify-end mt-4 pt-4 border-t">
                                <div className="text-right">
                                    <p className="text-muted-foreground">{t('reports.totalConsumption')}</p>
                                    <p className="text-2xl font-bold">{report.totalConsumptionValue.toFixed(2)} DA</p>
                                </div>
                            </div>
                        }
                    </CardContent>
                </Card>
            )}

            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                <DialogContent className="max-w-4xl p-0">
                    <DialogHeader className="p-6 pb-0">
                        <DialogTitle>{t('reports.printPreview')}</DialogTitle>
                    </DialogHeader>
                    {report && <ReportPreview report={report} showPrices={showPrices} />}
                </DialogContent>
            </Dialog>
        </div>
    )
}
