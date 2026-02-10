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
    const safeInitialItems = useMemo(() => (initialItems || []).sort((a,b) => a.itemName.localeCompare(b.itemName)), [initialItems]);

    useEffect(() => {
        if (itemsError) {
            toast({
                variant: 'destructive',
                title: 'Error loading data',
                description: itemsError.message,
            });
        }
    }, [itemsError, toast]);
    
    const groupedForCount = useMemo(() => {
        const groups: Record<string, {
            name: string;
            category: string;
            unit: string;
            systemQty: number;
            pmp: number;
            variants: InventoryItem[];
        }> = {};

        safeInitialItems.forEach(item => {
            const key = item.itemName;
            if (!groups[key]) {
                groups[key] = {
                    name: item.itemName,
                    category: item.category,
                    unit: item.unit, // Assumes unit is same across variants for aggregation
                    systemQty: 0,
                    pmp: 0,
                    variants: []
                };
            }
            groups[key].systemQty += item.qty;
            groups[key].variants.push(item);
        });
        
        Object.values(groups).forEach(group => {
            const totalValue = group.variants.reduce((acc, v) => acc + (v.qty * v.pmp), 0);
            group.pmp = group.systemQty > 0 ? totalValue / group.systemQty : 0;
        });

        return Object.values(groups);
    }, [safeInitialItems]);

    const filteredItems = useMemo(() =>
        groupedForCount.filter(item =>
            item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.category.toLowerCase().includes(searchTerm.toLowerCase())
        ), [groupedForCount, searchTerm]);

    const handleCountChange = (itemName: string, value: string) => {
        const newCount = value === '' ? null : parseInt(value, 10);
        if (newCount !== null && (isNaN(newCount) || newCount < 0)) return;
        setCountedItems(prev => ({ ...prev, [itemName]: newCount }));
    };

    const handleSaveCount = async () => {
        const itemsToUpdate: CountedItemForReport[] = [];
        
        Object.entries(countedItems).forEach(([itemName, countedQty]) => {
            if (countedQty === null || countedQty === undefined) return;
    
            const group = groupedForCount.find(g => g.name === itemName);
            if (!group) return;
    
            // For now, we'll create a single representative item for the report.
            // A more advanced implementation would distribute the difference.
            const systemQty = group.systemQty;
            const difference = countedQty - systemQty;
    
            itemsToUpdate.push({
                id: group.variants[0].id, // Use first variant's ID as representative
                name: group.name,
                category: group.category,
                unit: group.unit,
                pmp: group.pmp, // Use weighted average PMP
                systemQty: systemQty,
                countedQty: countedQty,
                difference: difference,
            });
        });

        if (itemsToUpdate.length === 0) {
            toast({ variant: 'destructive', title: t('error'), description: t('inventoryCount.noItemsError') });
            return;
        }

        const result = await saveInventoryCountAction(itemsToUpdate, warehouseName);

        if (result.success && result.report) {
            toast({ title: t('adminDashboard.success'), description: result.message });
            setReportData(result.report);
            setIsPreviewOpen(true);
            setCountedItems({});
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
                            <InventoryWorksheetPrint items={[]} warehouseName={warehouseName} />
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
                                {filteredItems.length > 0 ? filteredItems.map(item => {
                                    const countedQty = countedItems[item.name];
                                    const difference = (countedQty !== null && countedQty !== undefined) ? countedQty - item.systemQty : 0;
                                    
                                    return (
                                    <TableRow key={item.name}>
                                        <TableCell>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-sm text-muted-foreground">{item.category}</p>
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
                                )}) : (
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
