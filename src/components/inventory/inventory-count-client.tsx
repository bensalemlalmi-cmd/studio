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
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { InventoryCountPreview } from './inventory-count-preview';
import { InventoryWorksheetPrint } from './inventory-worksheet-print';
import { Check, Search } from 'lucide-react';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';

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
    const safeInitialItems = useMemo(() => initialItems || [], [initialItems]);

    useEffect(() => {
        if (itemsError) {
            toast({
                variant: 'destructive',
                title: 'Error loading data',
                description: itemsError.message,
            });
        }
    }, [itemsError, toast]);
    
    const groupedByCategory = useMemo(() => {
        const aggregatedItemsByName: Record<string, {
            name: string;
            category: string;
            unit: string;
            systemQty: number;
            pmp: number;
            variants: InventoryItem[];
        }> = {};

        safeInitialItems.forEach(item => {
            const key = item.itemName;
            if (!aggregatedItemsByName[key]) {
                aggregatedItemsByName[key] = {
                    name: item.itemName,
                    category: item.category,
                    unit: item.unit,
                    systemQty: 0,
                    pmp: 0,
                    variants: []
                };
            }
            aggregatedItemsByName[key].systemQty += item.qty;
            aggregatedItemsByName[key].variants.push(item);
        });

        Object.values(aggregatedItemsByName).forEach(group => {
            const totalValue = group.variants.reduce((acc, v) => acc + (v.qty * v.pmp), 0);
            group.pmp = group.systemQty > 0 ? totalValue / group.systemQty : 0;
        });
        
        const aggregatedItemsList = Object.values(aggregatedItemsByName).sort((a,b) => a.name.localeCompare(b.name, 'fr', {sensitivity: 'base'}));

        const categoryGroups: Record<string, typeof aggregatedItemsList> = {};
        aggregatedItemsList.forEach(item => {
            const category = item.category || t('warehouse.uncategorized');
            if (!categoryGroups[category]) {
                categoryGroups[category] = [];
            }
            categoryGroups[category].push(item);
        });

        return Object.keys(categoryGroups)
            .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }))
            .map(category => ({
                categoryName: category,
                items: categoryGroups[category]
            }));
    }, [safeInitialItems, t]);

    const groupedForWorksheet = useMemo(() => {
        return groupedByCategory.map(group => ({
            categoryName: group.categoryName,
            items: group.items.map(item => ({
                id: item.variants[0]?.id || '',
                name: item.name,
                category: item.category,
                unit: item.unit,
                pmp: item.pmp,
                systemQty: item.systemQty,
                countedQty: 0,
                difference: 0,
            }))
        }));
    }, [groupedByCategory]);


    const filteredData = useMemo(() => {
        if (!searchTerm.trim()) {
            return groupedByCategory;
        }
        const lowerSearchTerm = searchTerm.toLowerCase();

        const result: { categoryName: string; items: any[] }[] = [];
        for (const group of groupedByCategory) {
            if (group.categoryName.toLowerCase().includes(lowerSearchTerm)) {
                result.push(group);
                continue;
            }
            const filteredItems = group.items.filter(item => 
                item.name.toLowerCase().includes(lowerSearchTerm)
            );
            if (filteredItems.length > 0) {
                result.push({ ...group, items: filteredItems });
            }
        }
        return result;
    }, [groupedByCategory, searchTerm]);

    const handleCountChange = (itemName: string, value: string) => {
        const newCount = value === '' ? null : parseInt(value, 10);
        if (newCount !== null && (isNaN(newCount) || newCount < 0)) return;
        setCountedItems(prev => ({ ...prev, [itemName]: newCount }));
    };

    const handleSaveCount = async () => {
        if (!firestore || !user) {
            toast({ variant: 'destructive', title: t('error'), description: 'User or database not available.' });
            return;
        }
        
        const itemsWithDifference = Object.entries(countedItems)
          .map(([itemName, countedQty]) => {
            if (countedQty === null || countedQty === undefined) return null;
            
            let group = null;
            for (const categoryGroup of groupedByCategory) {
                const foundItem = categoryGroup.items.find(item => item.name === itemName);
                if (foundItem) {
                    group = foundItem;
                    break;
                }
            }
            
            if (!group) return null;
            const systemQty = group.systemQty;
            const difference = countedQty - systemQty;
            if (difference === 0) return null;
            
            return {
              ...group,
              countedQty,
              difference,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (itemsWithDifference.length === 0) {
            toast({ variant: 'destructive', title: t('error'), description: t('inventoryCount.noItemsError') });
            return;
        }

        try {
            const batch = writeBatch(firestore);
            const reportItems: CountedItemForReport[] = [];
            let totalDifferenceValue = 0;

            for (const group of itemsWithDifference) {
                let diffToApply = group.difference;
                
                if (diffToApply > 0) {
                     const firstVariant = group.variants[0];
                     const variantRef = doc(firestore, 'inventoryItems', firstVariant.id);
                     batch.update(variantRef, { qty: firstVariant.qty + diffToApply });
                } else {
                     const variantsSorted = [...group.variants].sort((a,b) => b.qty - a.qty);
                     for (const variant of variantsSorted) {
                         if (diffToApply === 0) break;
                         const variantRef = doc(firestore, 'inventoryItems', variant.id);
                         const removalAmount = Math.min(variant.qty, Math.abs(diffToApply));
                         batch.update(variantRef, { qty: variant.qty - removalAmount });
                         diffToApply += removalAmount;
                     }
                }

                const reportItem: CountedItemForReport = {
                    id: group.variants[0].id,
                    name: group.name,
                    category: group.category,
                    unit: group.unit,
                    pmp: group.pmp,
                    systemQty: group.systemQty,
                    countedQty: group.countedQty,
                    difference: group.difference,
                };
                reportItems.push(reportItem);
                totalDifferenceValue += group.difference * group.pmp;
                
                const transactionRef = doc(collection(firestore, 'transactions'));
                batch.set(transactionRef, {
                    itemId: group.variants[0].id,
                    transactionType: 'Ajustement',
                    quantity: group.difference,
                    unitPrice: group.pmp,
                    totalPrice: group.difference * group.pmp,
                    warehouse: warehouseName,
                    user: user.uid,
                    date: serverTimestamp(),
                    details: `Ajustement d'inventaire`
                });
            }
            
            const reportDate = new Date();
            const reportDoc: InventoryCountReport = {
                date: reportDate,
                warehouseName: warehouseName,
                items: reportItems,
                totalDifferenceValue: totalDifferenceValue,
            };
            const reportRef = doc(collection(firestore, 'inventoryCounts'));
            batch.set(reportRef, reportDoc);

            await batch.commit();
            
            toast({ title: t('adminDashboard.success'), description: "L'inventaire a été enregistré et le stock mis à jour." });
            setReportData({ ...reportDoc, id: reportRef.id });
            setIsPreviewOpen(true);
            setCountedItems({});

        } catch (e: any) {
            console.error("Inventory count save error:", e);
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: e.message || "Une erreur est survenue lors de l'enregistrement de l'inventaire." });
        }
    };
    
    const isSaveDisabled = Object.values(countedItems).every(val => val === null || val === undefined);

    if (isLoading) {
        return <InventoryCountSkeleton />;
    }
    
    let itemCounter = 0;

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
                            <InventoryWorksheetPrint groupedItems={groupedForWorksheet} warehouseName={warehouseName} />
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
                                    <TableHead className="w-[50px] text-center">N°</TableHead>
                                    <TableHead>{t('inventoryCount.thDesignation')}</TableHead>
                                    <TableHead className="text-center w-[150px]">{t('inventoryCount.thSystemQty')}</TableHead>
                                    <TableHead className="text-center w-[150px]">{t('inventoryCount.thCountedQty')}</TableHead>
                                    <TableHead className="text-center w-[150px]">{t('inventoryCount.thDifference')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredData.length > 0 ? (
                                    filteredData.map(group => (
                                        <React.Fragment key={group.categoryName}>
                                            <TableRow className="bg-muted/50 hover:bg-muted/50">
                                                <TableCell colSpan={5} className="p-2 font-bold">
                                                    {group.categoryName}
                                                </TableCell>
                                            </TableRow>
                                            {group.items.map(item => {
                                                itemCounter++;
                                                const countedQty = countedItems[item.name];
                                                const difference = (countedQty !== null && countedQty !== undefined) ? countedQty - item.systemQty : 0;
                                                return (
                                                    <TableRow key={item.name}>
                                                        <TableCell className="text-center w-[50px]">{itemCounter}</TableCell>
                                                        <TableCell>
                                                            <p className="font-medium">{item.name}</p>
                                                        </TableCell>
                                                        <TableCell className="text-center font-medium">{item.systemQty} {item.unit}</TableCell>
                                                        <TableCell>
                                                            <Input
                                                                type="number"
                                                                className="text-center"
                                                                value={countedQty ?? ''}
                                                                onChange={(e) => handleCountChange(item.name, e.target.value)}
                                                                min={0}
                                                            />
                                                        </TableCell>
                                                        <TableCell className={`text-center font-bold ${difference > 0 ? 'text-green-600' : difference < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                                                            {(countedQty !== null && countedQty !== undefined) ? (difference > 0 ? `+${difference}` : difference) : '—'}
                                                        </TableCell>
                                                    </TableRow>
                                                )
                                            })}
                                        </React.Fragment>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">{t('inventoryCount.noItems')}</TableCell>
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
