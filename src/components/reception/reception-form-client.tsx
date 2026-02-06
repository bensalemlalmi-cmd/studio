'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Check, Loader2 } from 'lucide-react';
import type { PurchaseOrder, InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, query, where, writeBatch, getDocs, serverTimestamp, Timestamp } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { notFound } from 'next/navigation';

function ReceptionFormSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2 mt-2" />
            </CardHeader>
            <CardContent>
                <div className="flex justify-end mb-4">
                    <Skeleton className="h-10 w-48" />
                </div>
                <Skeleton className="h-[60vh] w-full" />
            </CardContent>
        </Card>
    );
}

interface ReceptionFormClientProps {
  orderId: string;
  warehouseId: string;
}

export function ReceptionFormClient({ orderId, warehouseId }: ReceptionFormClientProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const [quantities, setQuantities] = useState<Record<string, number | ''>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Data Fetching
  const orderRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'purchaseOrders', orderId);
  }, [firestore, user, orderId]);

  const { data: order, isLoading: orderLoading, error: orderError } = useDoc<PurchaseOrder>(orderRef);
  
  // This is potentially inefficient if there are many items, but necessary to find items by ref
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    const warehouseName = order?.warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    if (!warehouseName) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
  }, [firestore, user, order]);

  const { data: inventoryData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);
  const inventory = inventoryData || [];

  const isLoading = isUserLoading || orderLoading || inventoryLoading;

  useEffect(() => {
    if (orderError || inventoryError) {
        toast({ variant: 'destructive', title: 'Error', description: orderError?.message || inventoryError?.message });
    }
  }, [orderError, inventoryError, toast]);
  
  useEffect(() => {
      if (order && (order.status === 'completed' || order.warehouseId !== warehouseId)) {
          notFound();
      }
  }, [order, warehouseId]);

  const handleQuantityChange = (itemId: string, value: string, max: number) => {
    const numValue = value === '' ? '' : parseInt(value, 10);
    if (numValue === '') {
        setQuantities(prev => ({ ...prev, [itemId]: '' }));
    } else if (!isNaN(numValue) && numValue >= 0 && numValue <= max) {
        setQuantities(prev => ({ ...prev, [itemId]: numValue }));
    }
  };

  const handleSubmit = async () => {
    if (!firestore || !order) return;
    
    const receivedItems = order.items.map(item => ({
        ...item,
        quantityNow: quantities[item.id] || 0
    })).filter(item => item.quantityNow > 0);

    if (receivedItems.length === 0) {
        toast({ variant: 'destructive', title: t('error'), description: t('reception.noItemsReceivedError') });
        return;
    }
    
    setIsSubmitting(true);
    
    try {
        const batch = writeBatch(firestore);

        let allItemsReceived = true;
        const updatedOrderItems = [...order.items];

        for (const receivedItem of receivedItems) {
            // Find and update Inventory Item
            const inventoryItemRef = inventory.find(inv => inv.ref === receivedItem.reference);
            let targetItemRef;
            let currentQty = 0;
            let currentPmp = 0;

            if (inventoryItemRef) { // Item exists, update it
                targetItemRef = doc(firestore, 'inventoryItems', inventoryItemRef.id);
                currentQty = inventoryItemRef.qty;
                currentPmp = inventoryItemRef.pmp;
            } else { // Item does not exist, create it
                targetItemRef = doc(collection(firestore, 'inventoryItems'));
                const warehouseName = warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
                const newItemData = {
                    itemName: receivedItem.itemName,
                    category: receivedItem.category,
                    ref: receivedItem.reference,
                    barcode: `BC-${Date.now()}-${Math.floor(Math.random() * 100)}`,
                    qty: 0,
                    pmp: 0,
                    warehouse: warehouseName,
                    unit: receivedItem.unit,
                    minStock: 10,
                    entryDate: new Date().toISOString(),
                };
                batch.set(targetItemRef, newItemData);
            }
            
            const newTotalQty = currentQty + receivedItem.quantityNow;
            const newPmp = newTotalQty > 0 ? ((currentQty * currentPmp) + (receivedItem.quantityNow * receivedItem.unitPrice)) / newTotalQty : 0;
            
            batch.update(targetItemRef, { qty: newTotalQty, pmp: newPmp });

            // Create Transaction Log
            const transactionRef = doc(collection(firestore, 'transactions'));
            batch.set(transactionRef, {
                itemId: targetItemRef.id,
                transactionType: 'Purchase',
                quantity: receivedItem.quantityNow,
                unitPrice: receivedItem.unitPrice,
                totalPrice: receivedItem.quantityNow * receivedItem.unitPrice,
                warehouse: warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                user: user?.uid,
                date: serverTimestamp(),
            });

            // Update quantityReceived in the order item
            const orderItemIndex = updatedOrderItems.findIndex(i => i.id === receivedItem.id);
            if (orderItemIndex > -1) {
                updatedOrderItems[orderItemIndex].quantityReceived += receivedItem.quantityNow;
            }
        }

        // Check if all items are fully received
        for (const item of updatedOrderItems) {
            if (item.quantityReceived < item.quantity) {
                allItemsReceived = false;
                break;
            }
        }
        
        // Update Purchase Order
        const finalStatus = allItemsReceived ? 'completed' : 'partially-received';
        batch.update(orderRef, { items: updatedOrderItems, status: finalStatus });

        await batch.commit();

        toast({ title: t('adminDashboard.success'), description: t('reception.successMessage') });
        router.push(`/warehouse/${warehouseId}/purchase-reception`);
        router.refresh();

    } catch(e: any) {
        console.error("Reception failed:", e);
        toast({ variant: 'destructive', title: t('error'), description: e.message || t('reception.errorMessage') });
    } finally {
        setIsSubmitting(false);
    }
  };

  const isConfirmDisabled = Object.values(quantities).every(q => !q || q === 0) || isSubmitting;

  if (isLoading) {
    return <ReceptionFormSkeleton />;
  }
  
  if (!order) {
    // This can happen briefly or if the order doesn't exist.
    // A more robust solution might show a not-found component.
    return <ReceptionFormSkeleton />;
  }

  return (
    <Card>
        <CardHeader>
            <CardTitle>{t('reception.formTitle')} {order.id}</CardTitle>
            <CardDescription>{t('reception.formDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
             <div className="flex justify-end mb-4">
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button disabled={isConfirmDisabled}>
                            {isSubmitting ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Check className="mr-2 h-4 w-4" />
                            )}
                            {t('reception.confirmButton')}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>{t('reception.confirmTitle')}</AlertDialogTitle>
                            <AlertDialogDescription>
                                {t('reception.confirmDescription')}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                            <AlertDialogAction onClick={handleSubmit}>{t('deliveryNote.confirm')}</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            <ScrollArea className="h-[65vh] border rounded-md">
                <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                        <TableRow>
                            <TableHead>{t('purchaseOrder.designation')}</TableHead>
                            <TableHead className="text-center">{t('reception.ordered')}</TableHead>
                            <TableHead className="text-center">{t('reception.received')}</TableHead>
                            <TableHead className="text-center">{t('reception.remaining')}</TableHead>
                            <TableHead className="w-[180px] text-center">{t('reception.receivingNow')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {order.items.map(item => {
                            const remaining = item.quantity - item.quantityReceived;
                            if (remaining <= 0) return null; // Don't show fully received items
                            
                            return (
                                <TableRow key={item.id}>
                                    <TableCell>
                                        <p className="font-medium">{item.itemName}</p>
                                        <p className="text-sm text-muted-foreground">{item.category} / {item.reference}</p>
                                    </TableCell>
                                    <TableCell className="text-center">{item.quantity}</TableCell>
                                    <TableCell className="text-center">{item.quantityReceived}</TableCell>
                                    <TableCell className="text-center font-bold">{remaining}</TableCell>
                                    <TableCell>
                                        <Input
                                            type="number"
                                            className="text-center"
                                            placeholder="0"
                                            value={quantities[item.id] || ''}
                                            onChange={(e) => handleQuantityChange(item.id, e.target.value, remaining)}
                                            min={0}
                                            max={remaining}
                                        />
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </ScrollArea>
        </CardContent>
    </Card>
  );
}
