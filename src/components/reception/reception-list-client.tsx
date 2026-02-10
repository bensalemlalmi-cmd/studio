'use client';

import React, { useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { PackageCheck, PlusCircle, Trash2, MoreHorizontal } from 'lucide-react';
import type { SupplierInvoice } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { useRouter } from 'next/navigation';
import { InvoiceImportDialog } from './invoice-import-dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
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
  
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  const invoicesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'supplierInvoices'), 
        where('warehouseId', '==', warehouseId)
    );
  }, [firestore, user, warehouseId]);

  const { data: invoicesData, isLoading: invoicesLoading, error: invoicesError } = useCollection<SupplierInvoice>(invoicesQuery);
  const isLoading = isUserLoading || invoicesLoading;

  useEffect(() => {
    if (invoicesError) {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to load invoices: ${invoicesError.message}` });
    }
  }, [invoicesError, toast]);
  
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

  const handleDeleteInvoice = (invoiceId: string) => {
    if (!firestore) return;
    const invoiceRef = doc(firestore, 'supplierInvoices', invoiceId);
    deleteDocumentNonBlocking(invoiceRef);
    toast({
        title: t('adminDashboard.success'),
        description: t('reception.deleteInvoiceSuccess')
    });
  };

  if (isLoading) {
      return <ReceptionListSkeleton />;
  }

  return (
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
                                            {invoice.status === 'pending-reception' && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:bg-destructive focus:text-destructive-foreground">
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            <span>{t('warehouse.delete')}</span>
                                                        </DropdownMenuItem>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>{t('reception.deleteInvoiceTitle')}</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                {t('reception.deleteInvoiceDesc', { invoiceNumber: invoice.invoiceNumber })}
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                                            <AlertDialogAction onClick={() => handleDeleteInvoice(invoice.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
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
  );
}
