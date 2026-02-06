'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Check, Loader2, Printer, History } from 'lucide-react';
import type { SupplierInvoice, InventoryItem, DeliveryNote } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, query, where, writeBatch, serverTimestamp } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { notFound } from 'next/navigation';
import { ReceptionStatusPrint } from './reception-status-print';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ItemConsumptionHistoryDialog } from './item-consumption-history-dialog';

function ReceptionFormSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-4 w-1/2 mt-2" />
            </CardHeader>
            <CardContent>
                <div className="flex justify-end gap-2 mb-4">
                    <Skeleton className="h-10 w-32" />
                    <Skeleton className="h-10 w-48" />
                </div>
                <Skeleton className="h-[60vh] w-full" />
            </CardContent>
        </Card>
    );
}

interface ReceptionFormClientProps {
  invoiceId: string;
  warehouseId: string;
}

export function ReceptionFormClient({ invoiceId, warehouseId }: ReceptionFormClientProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const [quantities, setQuantities] = useState<Record<string, number | ''>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  const invoiceRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return doc(firestore, 'supplierInvoices', invoiceId);
  }, [firestore, user, invoiceId]);

  const { data: invoice, isLoading: invoiceLoading, error: invoiceError } = useDoc<SupplierInvoice>(invoiceRef);
  
  const warehouseName = warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
  }, [firestore, user, warehouseName]);

  const deliveryNotesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'deliveryNotes'), where('warehouseId', '==', warehouseId));
  }, [firestore, user, warehouseId]);

  const { data: inventoryData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);
  const { data: deliveryNotesData, isLoading: notesLoading, error: notesError } = useCollection<DeliveryNote>(deliveryNotesQuery);
  
  const inventory = inventoryData || [];
  const deliveryNotes = deliveryNotesData || [];

  const isLoading = isUserLoading || invoiceLoading || inventoryLoading || notesLoading;

  useEffect(() => {
    if (invoiceError || inventoryError || notesError) {
        toast({ variant: 'destructive', title: 'Error', description: invoiceError?.message || inventoryError?.message || notesError?.message });
    }
  }, [invoiceError, inventoryError, notesError, toast]);
  
  useEffect(() => {
      if (invoice && (invoice.status === 'completed' || invoice.warehouseId !== warehouseId)) {
          notFound();
      }
  }, [invoice, warehouseId]);

  const handleQuantityChange = (itemId: string, value: string, max: number) => {
    const numValue = value === '' ? '' : parseInt(value, 10);
    if (numValue === '') {
        setQuantities(prev => ({ ...prev, [itemId]: '' }));
    } else if (!isNaN(numValue) && numValue >= 0 && numValue <= max) {
        setQuantities(prev => ({ ...prev, [itemId]: numValue }));
    }
  };

  const handleSubmit = async () => {
    if (!firestore || !invoice || !user) return;
    
    const itemsBeingReceived = invoice.items.map(item => ({
        ...item,
        quantityNow: quantities[item.id] || 0
    })).filter(item => item.quantityNow > 0);

    if (itemsBeingReceived.length === 0) {
        toast({ variant: 'destructive', title: t('error'), description: t('reception.noItemsReceivedError') });
        return;
    }
    
    setIsSubmitting(true);
    
    try {
        const batch = writeBatch(firestore);
        const updatedInvoiceItems = [...invoice.items];

        for (const receivedItem of itemsBeingReceived) {
            // 1. Find and update Inventory Item (or create if new)
            const inventoryItem = inventory.find(inv => inv.ref && receivedItem.reference && inv.ref.toLowerCase() === receivedItem.reference.toLowerCase());
            let targetItemRef;
            let currentQty = 0;
            let currentPmp = 0;

            if (inventoryItem) { // Item exists, update it
                targetItemRef = doc(firestore, 'inventoryItems', inventoryItem.id);
                currentQty = inventoryItem.qty;
                currentPmp = inventoryItem.pmp;
            } else { // Item does not exist, create it
                targetItemRef = doc(collection(firestore, 'inventoryItems'));
                const newItemData = {
                    itemName: receivedItem.itemName,
                    category: receivedItem.category,
                    ref: receivedItem.reference,
                    barcode: `BC-${Date.now()}-${Math.floor(Math.random() * 100)}`,
                    qty: 0,
                    pmp: 0,
                    warehouse: warehouseName,
                    unit: receivedItem.unit,
                    minStock: receivedItem.minStock || 10, // Use minStock from invoice, or default
                    entryDate: new Date().toISOString(),
                };
                batch.set(targetItemRef, newItemData);
            }
            
            const newTotalQty = currentQty + receivedItem.quantityNow;
            const newPmp = newTotalQty > 0 ? ((currentQty * currentPmp) + (receivedItem.quantityNow * receivedItem.unitPrice)) / newTotalQty : receivedItem.unitPrice;
            
            batch.update(targetItemRef, { qty: newTotalQty, pmp: newPmp, lastUpdated: serverTimestamp() });

            // 2. Create Transaction Log
            const transactionRef = doc(collection(firestore, 'transactions'));
            batch.set(transactionRef, {
                itemId: targetItemRef.id,
                transactionType: 'Purchase',
                quantity: receivedItem.quantityNow,
                unitPrice: receivedItem.unitPrice,
                totalPrice: receivedItem.quantityNow * receivedItem.unitPrice,
                warehouse: warehouseName,
                user: user.uid,
                date: serverTimestamp(),
            });

            // 3. Update receptionHistory in the invoice item
            const invoiceItemIndex = updatedInvoiceItems.findIndex(i => i.id === receivedItem.id);
            if (invoiceItemIndex > -1) {
                updatedInvoiceItems[invoiceItemIndex].receptionHistory.push({
                    date: new Date().toISOString(),
                    quantity: receivedItem.quantityNow,
                });
            }
        }
        
        // 4. Check if all items are fully received and update invoice status
        let allItemsReceived = true;
        for (const item of updatedInvoiceItems) {
            const totalReceived = item.receptionHistory.reduce((sum, rec) => sum + rec.quantity, 0);
            if (totalReceived < item.quantity) {
                allItemsReceived = false;
                break;
            }
        }
        
        const finalStatus = allItemsReceived ? 'completed' : 'partially-received';
        batch.update(invoiceRef, { items: updatedInvoiceItems, status: finalStatus });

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
  
  if (!invoice) {
    return <ReceptionFormSkeleton />;
  }

  return (
    <>
    <Card>
        <CardHeader>
            <CardTitle>{t('reception.formTitle')} {invoice.invoiceNumber}</CardTitle>
            <CardDescription>{t('reception.formDescription')} | {invoice.supplierName}</CardDescription>
        </CardHeader>
        <CardContent>
             <div className="flex justify-end gap-2 mb-4">
                 <Button variant="outline" onClick={() => setIsPrintPreviewOpen(true)}>
                     <Printer className="mr-2 h-4 w-4" />
                     {t('reception.receptionStatusReport')}
                 </Button>
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button disabled={isConfirmDisabled}>
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                            {t('reception.confirmButton')}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>{t('reception.confirmTitle')}</AlertDialogTitle>
                            <AlertDialogDescription>{t('reception.confirmDescription')}</AlertDialogDescription>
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
                            <TableHead className="w-[80px] text-right">{t('adminDashboard.actions')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {invoice.items.map(item => {
                            const totalReceived = item.receptionHistory?.reduce((sum, rec) => sum + rec.quantity, 0) || 0;
                            const remaining = item.quantity - totalReceived;
                            if (remaining <= 0) return null;
                            
                            const inventoryItem = inventory.find(inv => inv.ref && item.reference && inv.ref.toLowerCase() === item.reference.toLowerCase());

                            return (
                                <TableRow key={item.id}>
                                    <TableCell>
                                        <p className="font-medium">{item.itemName}</p>
                                        <p className="text-sm text-muted-foreground">{item.category} / {item.reference}</p>
                                    </TableCell>
                                    <TableCell className="text-center">{item.quantity}</TableCell>
                                    <TableCell className="text-center">{totalReceived}</TableCell>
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
                                    <TableCell className="text-right">
                                        <ItemConsumptionHistoryDialog item={item} inventoryItem={inventoryItem} deliveryNotes={deliveryNotes}>
                                            <Button variant="ghost" size="icon" disabled={!inventoryItem} title={t('history.title')}>
                                                <History className="h-4 w-4" />
                                            </Button>
                                        </ItemConsumptionHistoryDialog>
                                      </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </ScrollArea>
        </CardContent>
    </Card>
    <Dialog open={isPrintPreviewOpen} onOpenChange={setIsPrintPreviewOpen}>
        <DialogContent className="max-w-4xl p-0">
            <ReceptionStatusPrint invoice={invoice} />
        </DialogContent>
    </Dialog>
    </>
  );
}
