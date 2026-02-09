'use client';

import React, { useState, useMemo, useEffect } from 'react';
import type { InventoryItem, InventoryCountReport, CountedItemForReport } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { saveInventoryCountAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { InventoryCountPreview } from './inventory-count-preview';
import { InventoryWorksheetPrint } from './inventory-worksheet-print';
import { Check, Search } from 'lucide-react';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { getBaseName } from '@/lib/utils';

function InventoryCountSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </CardHeader>
            <CardContent>
                <div className="flex justify-between items-center mb-4">
                    <Skeleton className="h-10 w-64" />
                    <div className="flex gap-2">
                        <Skeleton className="h-10 w-28" />
                        <Skeleton className="h-10 w-44" />
                    </div>
                </div>
                <Skeleton className="h-[65vh] w-full" />
            </CardContent>
        </Card>
    );
}

export function InventoryCountClient({ warehouseName }: { warehouseName: string }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const [countedItems, setCountedItems] = useState<Record<string, number | null>>({});
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [reportData, setReportData] = useState<InventoryCountReport | null>(null);

    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const inventoryItemsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
    }, [firestore, user, warehouseName]);

    const { data: initialItems, isLoading: itemsLoading, error: itemsError } = useCollection<InventoryItem>(inventoryItemsQuery);

    const isLoading = isUserLoading || itemsLoading;
    const safeInitialItems = initialItems || [];

    useEffect(() => {
        if (itemsError) {
            toast({
                variant: 'destructive',
                title: 'Error loading data',
                description: itemsError.message,
            });
        }
    }, [itemsError, toast]);

    const groupedItems = useMemo(() => {
        if (!safeInitialItems) return [];
        
        const groups: Record<string, { items: InventoryItem[], systemQty: number, pmp: number, unit: string, category: string }> = {};

        safeInitialItems.forEach(item => {
            const baseName = getBaseName(item.itemName);
            if (!groups[baseName]) {
                groups[baseName] = { items: [], systemQty: 0, pmp: 0, unit: item.unit, category: item.category };
            }
            groups[baseName].items.push(item);
        });

        for (const baseName in groups) {
            const group = groups[baseName];
            const totalQty = group.items.reduce((sum, item) => sum + item.qty, 0);
            const totalValue = group.items.reduce((sum, item) => sum + (item.qty * item.pmp), 0);
            group.systemQty = totalQty;
            group.pmp = totalQty > 0 ? totalValue / totalQty : 0;
        }

        return Object.values(groups).map(group => ({
            name: getBaseName(group.items[0].itemName),
            category: group.category,
            unit: group.unit,
            pmp: group.pmp,
            systemQty: group.systemQty
        })).sort((a,b) => a.name.localeCompare(b.name));
    }, [safeInitialItems]);
    
    const processedItems: CountedItemForReport[] = useMemo(() => 
        groupedItems.map(group => {
            const countedQty = countedItems[group.name] ?? null;
            const difference = countedQty !== null ? countedQty - group.systemQty : 0;
            return {
                id: group.name,
                name: group.name,
                category: group.category,
                unit: group.unit,
                pmp: group.pmp,
                systemQty: group.systemQty,
                countedQty: countedQty!,
                difference: difference
            };
        }), [groupedItems, countedItems]);
    
    const filteredItems = useMemo(() =>
        processedItems.filter(item =>
            item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.category.toLowerCase().includes(searchTerm.toLowerCase())
        ), [processedItems, searchTerm]);

    const handleCountChange = (itemName: string, value: string) => {
        const newCount = value === '' ? null : parseInt(value, 10);
        if (newCount !== null && (isNaN(newCount) || newCount < 0)) return;
        setCountedItems(prev => ({ ...prev, [itemName]: newCount }));
    };

    const handleSaveCount = async () => {
        const itemsToUpdate = processedItems.filter(item => item.countedQty !== null && item.countedQty !== undefined);

        if (itemsToUpdate.length === 0) {
            toast({ variant: 'destructive', title: t('error'), description: t('inventoryCount.noItemsError') });
            return;
        }

        const result = await saveInventoryCountAction(itemsToUpdate, warehouseName);

        if (result.success && result.report) {
            toast({ title: t('adminDashboard.success'), description: result.message });
            setReportData(result.report);
            setIsPreviewOpen(true);
            setCountedItems({}); // Reset counts after successful save
        } else {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
        }
    };
    
    const isSaveDisabled = Object.values(countedItems).every(val => val === null || val === undefined);

    if (isLoading) {
        return <InventoryCountSkeleton />;
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle>{t('inventoryCount.title')}</CardTitle>
                    <CardDescription>{t('inventoryCount.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-between items-center mb-4">
                        <div className="relative w-full max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('inventoryCount.searchPlaceholder')}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                         <div className="flex items-center gap-2">
                            <InventoryWorksheetPrint items={processedItems} warehouseName={warehouseName} />
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button disabled={isSaveDisabled}>
                                        <Check className="mr-2 h-4 w-4" />
                                        {t('inventoryCount.confirmButton')}
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>{t('inventoryCount.alertTitle')}</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            {t('inventoryCount.alertDescription')}
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleSaveCount}>{t('deliveryNote.confirm')}</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </div>

                    <ScrollArea className="h-[65vh] border rounded-md">
                        <Table>
                            <TableHeader className="sticky top-0 bg-background z-10">
                                <TableRow>
                                    <TableHead>{t('inventoryCount.thDesignation')}</TableHead>
                                    <TableHead className="text-center w-[150px]">{t('inventoryCount.thSystemQty')}</TableHead>
                                    <TableHead className="text-center w-[150px]">{t('inventoryCount.thCountedQty')}</TableHead>
                                    <TableHead className="text-center w-[150px]">{t('inventoryCount.thDifference')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredItems.length > 0 ? filteredItems.map(item => (
                                    <TableRow key={item.id}>
                                        <TableCell>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">{item.category}</p>
                                        </TableCell>
                                        <TableCell className="text-center font-medium">{item.systemQty} {t(`units.${item.unit.toLowerCase()}`)}</TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                className="text-center"
                                                value={(countedItems[item.name] as number | null) ?? ''}
                                                onChange={(e) => handleCountChange(item.name, e.target.value)}
                                                min={0}
                                            />
                                        </TableCell>
                                        <TableCell className={`text-center font-bold ${item.difference > 0 ? 'text-green-600' : item.difference < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                                            {item.difference > 0 ? `+${item.difference}` : item.difference}
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">{t('inventoryCount.noItems')}</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>

            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                <DialogContent className="max-w-4xl p-0">
                    <DialogHeader className="p-6 pb-0">
                        <DialogTitle>{t('inventoryCount.previewTitle')}</DialogTitle>
                    </DialogHeader>
                    {reportData && <InventoryCountPreview report={reportData} />}
                </DialogContent>
            </Dialog>
        </>
    );
}
