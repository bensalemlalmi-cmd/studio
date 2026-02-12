'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { InventoryItem, PurchaseOrderItem, PurchaseOrder, DeliveryNote, DeliveryNoteItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, ShoppingCart, AlertTriangle, Box, PackageX, FileClock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';

function StatisticsSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2"><Skeleton className="h-[600px] w-full" /></div>
            <div className="lg:col-span-1 space-y-6"><Skeleton className="h-80 w-full" /><Skeleton className="h-80 w-full" /></div>
        </div>
    );
}

interface StatisticsClientProps {
    warehouseId: string;
    warehouseName: string;
}

// Sub-component for individual items in the list
function AnalysisItem({ item, children }: { item: InventoryItem; children?: React.ReactNode }) {
    const { t } = useLanguage();
    const isLow = item.qty > 0 && item.qty <= item.minStock;
    const isOut = item.qty === 0;

    return (
        <div className="flex items-center justify-between p-3 rounded-md hover:bg-muted/50">
            <div className="flex items-center gap-3">
                {children}
                <div>
                    <p className="font-semibold">{item.itemName}</p>
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                </div>
            </div>
            <div className="text-right">
                 {isOut ? (
                    <Badge variant="destructive">{t('statistics.outOfStock')}</Badge>
                ) : isLow ? (
                    <Badge variant="destructive" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20 hover:bg-yellow-500/20">{t('statistics.lowStock')}</Badge>
                ) : null}
                <p className="text-sm font-bold">{item.qty} <span className="text-xs text-muted-foreground">{t(`units.${item.unit.toLowerCase()}`)}</span></p>
            </div>
        </div>
    )
}

export function StatisticsClient({ warehouseId, warehouseName }: StatisticsClientProps) {
    const { t } = useLanguage();
    const router = useRouter();
    const { toast } = useToast();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const [selectedItems, setSelectedItems] = useState<string[]>([]);

    // Data Fetching
    const inventoryQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
    }, [firestore, user, warehouseName]);

    const deliveryNotesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'deliveryNotes'), where('warehouseId', '==', warehouseId));
    }, [firestore, user, warehouseId]);

    const pendingPOsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'purchaseOrders'), where('warehouseId', '==', warehouseId), where('status', '==', 'pending'));
    }, [firestore, user, warehouseId]);

    const { data: inventoryData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);
    const { data: deliveryNotesData, isLoading: notesLoading, error: notesError } = useCollection<DeliveryNote>(deliveryNotesQuery);
    const { data: pendingPOsData, isLoading: posLoading, error: posError } = useCollection<PurchaseOrder>(pendingPOsQuery);

    const inventory = inventoryData || [];
    const deliveryNotes = deliveryNotesData || [];
    const pendingPOs = pendingPOsData || [];

    const isLoading = isUserLoading || inventoryLoading || notesLoading || posLoading;

    useEffect(() => {
        if (inventoryError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load inventory: ${inventoryError.message}` });
        if (notesError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load delivery notes: ${notesError.message}` });
        if (posError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load purchase orders: ${posError.message}` });
    }, [inventoryError, notesError, posError, toast]);
    
    // Data Processing
    const analysis = useMemo(() => {
        const lowStock = inventory.filter(item => item.qty > 0 && item.qty <= item.minStock);
        const outOfStock = inventory.filter(item => item.qty === 0);

        const consumptionMap = new Map<string, number>();
        deliveryNotes.forEach(note => {
            (note.items || []).forEach((item: DeliveryNoteItem) => {
                if (item.inventoryItem?.id) {
                    const currentConsumption = consumptionMap.get(item.inventoryItem.id) || 0;
                    consumptionMap.set(item.inventoryItem.id, currentConsumption + item.quantity);
                }
            });
        });

        const mostConsumed = Array.from(consumptionMap.entries())
            .map(([itemId, consumption]) => {
                const itemDetails = inventory.find(i => i.id === itemId);
                return itemDetails ? { ...itemDetails, consumption } : null;
            })
            .filter((item): item is (InventoryItem & { consumption: number }) => item !== null)
            .sort((a, b) => b.consumption - a.consumption)
            .slice(0, 5);

        return { mostConsumed, lowStock, outOfStock };
    }, [inventory, deliveryNotes]);

    const itemsToOrder = [...analysis.outOfStock, ...analysis.lowStock];

    const handleToggleItem = (itemId: string) => {
        setSelectedItems(prev => 
            prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]
        );
    };

    const handleSelectAll = () => {
        if (selectedItems.length === itemsToOrder.length) {
            setSelectedItems([]);
        } else {
            setSelectedItems(itemsToOrder.map(item => item.id));
        }
    };

    const handleGeneratePO = () => {
        if (selectedItems.length === 0) {
            toast({
                variant: 'destructive',
                title: t('statistics.noItemSelected_title'),
                description: t('statistics.noItemSelected_desc'),
            });
            return;
        }

        const itemsForPO: Omit<PurchaseOrderItem, 'id'>[] = selectedItems.map(id => {
            const item = itemsToOrder.find(i => i.id === id);
            if (!item) return null;

            const quantityToOrder = Math.max(1, (item.minStock || 10) * 1.5 - (item.qty || 0));
            return {
                itemName: item.itemName,
                category: item.category,
                reference: item.ref || '',
                quantity: Math.ceil(quantityToOrder),
                unit: item.unit,
                vehicleRegistration: '',
            };
        }).filter((item): item is Omit<PurchaseOrderItem, 'id'> => item !== null);
        
        localStorage.setItem('po_prefill_items', JSON.stringify(itemsForPO));
        
        toast({
            title: t('statistics.poGeneration_title'),
            description: `${selectedItems.length} ${t('statistics.poGeneration_desc')}`,
        });

        router.push(`/warehouse/${warehouseId}/purchase-order`);
    };

    if (isLoading) {
        return <StatisticsSkeleton />;
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column for Order Generation */}
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-md">
                                <ShoppingCart className="h-6 w-6 text-primary"/>
                            </div>
                            <div>
                                <CardTitle>{t('statistics.generatePO')}</CardTitle>
                                <CardDescription>{t('statistics.generatePO_desc')}</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {itemsToOrder.length > 0 ? (
                             <>
                                <div className="flex items-center justify-between border-b pb-3 mb-3">
                                    <div className="flex items-center gap-3">
                                        <Checkbox
                                            id="select-all"
                                            checked={selectedItems.length > 0 && selectedItems.length === itemsToOrder.length}
                                            onCheckedChange={handleSelectAll}
                                        />
                                        <label htmlFor="select-all" className="text-sm font-medium">
                                            {t('statistics.selectAll')} ({selectedItems.length} / {itemsToOrder.length})
                                        </label>
                                    </div>
                                    <Button onClick={handleGeneratePO} disabled={selectedItems.length === 0}>
                                        <ShoppingCart className="mr-2 h-4 w-4"/>
                                        {t('statistics.generateButton')}
                                    </Button>
                                </div>
                                <ScrollArea className="h-[450px]">
                                    <div className="space-y-1 pr-4">
                                        {analysis.outOfStock.length > 0 && (
                                            <div className="mb-4">
                                                <h4 className="flex items-center gap-2 text-sm font-semibold text-destructive mb-2 px-3">
                                                    <PackageX className="h-4 w-4"/>
                                                    {t('statistics.outOfStock')}
                                                </h4>
                                                {analysis.outOfStock.map(item => (
                                                    <AnalysisItem item={item} key={item.id}>
                                                        <Checkbox
                                                            checked={selectedItems.includes(item.id)}
                                                            onCheckedChange={() => handleToggleItem(item.id)}
                                                        />
                                                    </AnalysisItem>
                                                ))}
                                            </div>
                                        )}
                                        {analysis.lowStock.length > 0 && (
                                            <div>
                                                <h4 className="flex items-center gap-2 text-sm font-semibold text-yellow-600 mb-2 px-3">
                                                     <AlertTriangle className="h-4 w-4"/>
                                                     {t('statistics.lowStock')}
                                                </h4>
                                                {analysis.lowStock.map(item => (
                                                    <AnalysisItem item={item} key={item.id}>
                                                         <Checkbox
                                                            checked={selectedItems.includes(item.id)}
                                                            onCheckedChange={() => handleToggleItem(item.id)}
                                                        />
                                                    </AnalysisItem>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                             </>
                        ) : (
                            <div className="h-[200px] flex flex-col items-center justify-center text-center bg-muted/50 rounded-md">
                                <Box className="h-10 w-10 text-muted-foreground mb-2"/>
                                <h4 className="font-semibold">{t('statistics.healthyInventory')}</h4>
                                <p className="text-sm text-muted-foreground">{t('statistics.healthyInventory_desc')}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
            {/* Right Column for analysis */}
            <div className="lg:col-span-1 space-y-6">
                 <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-500/10 rounded-md">
                                <TrendingUp className="h-6 w-6 text-green-600"/>
                            </div>
                            <div>
                                <CardTitle>{t('statistics.mostConsumed')}</CardTitle>
                                <CardDescription>{t('statistics.mostConsumed_desc')}</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {analysis.mostConsumed.length > 0 ? (
                            <ScrollArea className="h-[250px]">
                                <div className="space-y-2 pr-4">
                                    {analysis.mostConsumed.map(item => (
                                        <div key={item.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50">
                                            <div>
                                                <p className="font-semibold text-sm">{item.itemName}</p>
                                                <p className="text-xs text-muted-foreground">{item.category}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-base">{item.consumption}</p>
                                                <p className="text-xs text-muted-foreground">{t('statistics.consumed')}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        ) : (
                            <div className="h-[100px] flex items-center justify-center text-sm text-muted-foreground">
                                {t('statistics.noConsumption')}
                            </div>
                        )}
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-500/10 rounded-md">
                                <FileClock className="h-6 w-6 text-blue-600"/>
                            </div>
                            <div>
                                <CardTitle>{t('statistics.pendingOrders')}</CardTitle>
                                <CardDescription>{t('statistics.pendingOrders_desc')}</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {pendingPOs.length > 0 ? (
                             <ScrollArea className="h-[250px]">
                                <div className="space-y-4 pr-4">
                                    {pendingPOs.map(po => {
                                        const safeDate = (po.date as any)?.toDate ? (po.date as any).toDate() : new Date(po.date);
                                        return (
                                            <div key={po.id}>
                                                <h4 className="text-sm font-semibold mb-2">
                                                    {t('purchaseOrder.noteNumber')} {po.id} - <span className="text-muted-foreground">{format(safeDate, 'P')}</span>
                                                </h4>
                                                <div className="space-y-1 pl-4 border-l-2">
                                                    {(po.items || []).map(item => (
                                                         <div key={item.id} className="flex items-center justify-between text-sm">
                                                            <p>{item.itemName}</p>
                                                            <p className="font-medium">{item.quantity} {item.unit}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                             </ScrollArea>
                        ) : (
                             <div className="h-[100px] flex items-center justify-center text-sm text-muted-foreground">
                                {t('statistics.noPendingOrders')}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
