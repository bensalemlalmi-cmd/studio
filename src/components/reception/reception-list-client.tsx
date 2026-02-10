'use client';

import React, { useMemo, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { PackageCheck, PlusCircle, Trash2, MoreHorizontal } from 'lucide-react';
import type { SupplierInvoice, InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { useRouter } from 'next/navigation';
import { InvoiceImportDialog } from './invoice-import-dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function ReceptionListSkeleton() {
    return (
        <Card>
            <CardHeader>
                <div className='flex justify-between items-start'>
                    <div>
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="h-4 w-80 mt-2" />
                    </div>
                    <Skeleton className="h-10 w-48" />
                </div>
            </CardHeader>
            <CardContent>
                <Skeleton className="h-[60vh] w-full" />
            </CardContent>
        </Card>
    );
}

interface ReceptionListClientProps {
  warehouseId: string;
}

export function ReceptionListClient({ warehouseId }: ReceptionListClientProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const router = useRouter();
  const [invoiceToDelete, setInvoiceToDelete] = useState<SupplierInvoice | null>(null);
  
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  const invoicesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'supplierInvoices'), 
        where('warehouseId', '==', warehouseId)
    );
  }, [firestore, user, warehouseId]);

  const warehouseName = warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
  }, [firestore, user, warehouseName]);

  const { data: invoicesData, isLoading: invoicesLoading, error: invoicesError } = useCollection<SupplierInvoice>(invoicesQuery);
  const { data: inventoryData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);

  const isLoading = isUserLoading || invoicesLoading || inventoryLoading;
  const inventory = inventoryData || [];

  useEffect(() => {
    if (invoicesError) {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to load invoices: ${invoicesError.message}` });
    }
    if (inventoryError) {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to load inventory: ${inventoryError.message}` });
    }
  }, [invoicesError, inventoryError, toast]);
  
  const statusMap: Record<SupplierInvoice['status'], { text: string; className: string; }> = {
    'pending-reception': { text: t('search.statusPendingReception'), className: 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30' },
    'partially-received': { text: t('search.statusPartiallyReceived'), className: 'bg-blue-500/20 text-blue-700 border-blue-500/30' },
    completed: { text: t('search.statusCompleted'), className: 'bg-green-500/20 text-green-700 border-green-500/30' }
  };
  
  const sortedInvoices = useMemo(() => {
    return (invoicesData || []).sort((a, b) => {
        const dateA = a.invoiceDate ? (a.invoiceDate as any).toDate() : new Date(0);
        const dateB = b.invoiceDate ? (b.invoiceDate as any).toDate() : new Date(0);
        return dateB.getTime() - dateA.getTime();
    });
  }, [invoicesData]);

  const handleDeleteInvoice = async () => {
    if (!firestore || !invoiceToDelete || !user) return;
    
    if (invoiceToDelete.status === 'pending-reception') {
      const invoiceRef = doc(firestore, 'supplierInvoices', invoiceToDelete.id);
      deleteDocumentNonBlocking(invoiceRef);
      toast({
          title: t('adminDashboard.success'),
          description: t('reception.deleteInvoiceSuccess')
      });
      setInvoiceToDelete(null);
      return;
    }

    try {
        const batch = writeBatch(firestore);

        for (const item of invoiceToDelete.items) {
            const totalReceived = item.receptionHistory?.reduce((sum, rec) => sum + rec.quantity, 0) || 0;
            if (totalReceived === 0) continue;

            const inventoryItem = inventory.find(inv => inv.ref && item.reference && inv.ref.toLowerCase() === item.reference.toLowerCase());
            
            if (!inventoryItem) {
                console.warn(`Could not find inventory item with ref ${item.reference} to reverse transaction. Skipping.`);
                continue; 
            }

            const inventoryItemRef = doc(firestore, 'inventoryItems', inventoryItem.id);
            const newQty = inventoryItem.qty - totalReceived;

            if (newQty < 0) {
                throw new Error(`Impossible d'annuler la facture: le stock de "${item.itemName}" a déjà été consommé. Stock actuel: ${inventoryItem.qty}, Quantité reçue via cette facture: ${totalReceived}.`);
            }

            const valueRemoved = totalReceived * item.unitPrice;
            const currentValue = inventoryItem.qty * inventoryItem.pmp;
            const newValue = currentValue - valueRemoved;
            const newPmp = (newQty > 0) ? (newValue / newQty) : 0;

            batch.update(inventoryItemRef, {
                qty: newQty,
                pmp: newPmp,
                lastUpdated: serverTimestamp()
            });

            const transactionRef = doc(collection(firestore, 'transactions'));
            batch.set(transactionRef, {
                itemId: inventoryItem.id,
                transactionType: 'Purchase Cancellation',
                quantity: -totalReceived,
                unitPrice: item.unitPrice,
                totalPrice: -valueRemoved,
                warehouse: inventoryItem.warehouse,
                user: user.uid,
                date: serverTimestamp(),
                details: `Annulation de la facture ${invoiceToDelete.invoiceNumber}`
            });
        }

        const invoiceRef = doc(firestore, 'supplierInvoices', invoiceToDelete.id);
        batch.delete(invoiceRef);

        await batch.commit();
        
        toast({
            title: t('adminDashboard.success'),
            description: `La facture ${invoiceToDelete.invoiceNumber} a été annulée et le stock corrigé.`
        });

    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: t('adminDashboard.error'),
            description: error.message || "Une erreur est survenue lors de l'annulation.",
            duration: 8000,
        });
    } finally {
        setInvoiceToDelete(null);
    }
  };

  const getDeleteDialogDescription = () => {
    if (!invoiceToDelete) return '';
    let description = t('reception.deleteInvoiceDesc', { invoiceNumber: invoiceToDelete.invoiceNumber });
    if (invoiceToDelete.status !== 'pending-reception') {
        description += " Toutes les réceptions de stock associées à cette facture seront annulées et le stock sera corrigé.";
    }
    return description;
  }

  if (isLoading) {
      return <ReceptionListSkeleton />;
  }

  return (
    <>
    <Card>
        <CardHeader className="flex flex-row items-start justify-between">
            <div>
                <CardTitle>{t('reception.invoiceListTitle')}</CardTitle>
                <CardDescription>{t('reception.invoiceListDesc')}</CardDescription>
            </div>
            <div className="flex gap-2">
                <InvoiceImportDialog warehouseId={warehouseId} onImportSuccess={() => router.refresh()} />
                <Button onClick={() => router.push(`/warehouse/${warehouseId}/purchase-reception/new-invoice`)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    {t('reception.addManually')}
                </Button>
            </div>
        </CardHeader>
        <CardContent>
            <ScrollArea className="h-[65vh] border rounded-md">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>{t('reception.supplier')}</TableHead>
                    <TableHead>{t('reception.invoiceNumber')}</TableHead>
                    <TableHead>{t('reception.invoiceDate')}</TableHead>
                    <TableHead>{t('search.status')}</TableHead>
                    <TableHead className="text-right">{t('adminDashboard.actions')}</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {sortedInvoices.length > 0 ? (
                    sortedInvoices.map((invoice) => {
                        const statusInfo = statusMap[invoice.status];
                        return (
                            <TableRow key={invoice.id}>
                                <TableCell className="font-medium">{invoice.supplierName}</TableCell>
                                <TableCell className="font-mono">{invoice.invoiceNumber}</TableCell>
                                <TableCell>{invoice.invoiceDate ? format((invoice.invoiceDate as any).toDate(), 'dd/MM/yyyy') : ''}</TableCell>
                                <TableCell>
                                <Badge variant={'secondary'} className={statusInfo.className}>
                                    {statusInfo.text}
                                </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" className="h-8 w-8 p-0">
                                                <span className="sr-only">Open menu</span>
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onClick={() => router.push(`/warehouse/${warehouseId}/purchase-reception/${invoice.id}`)}
                                                disabled={invoice.status === 'completed'}
                                            >
                                                <PackageCheck className="mr-2 h-4 w-4" />
                                                <span>{t('reception.receiveButton')}</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onSelect={() => setInvoiceToDelete(invoice)} className="text-destructive focus:bg-destructive focus:text-destructive-foreground">
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                <span>{t('warehouse.delete')}</span>
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        )
                    })
                ) : (
                    <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                        {t('reception.noOrders')}
                    </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
            </ScrollArea>
        </CardContent>
    </Card>
    <AlertDialog open={!!invoiceToDelete} onOpenChange={(open) => !open && setInvoiceToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{t('reception.deleteInvoiceTitle')}</AlertDialogTitle>
                <AlertDialogDescription>
                    {getDeleteDialogDescription()}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setInvoiceToDelete(null)}>{t('warehouse.cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteInvoice} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
