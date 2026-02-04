'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Search, Eye, Edit, PackageCheck } from 'lucide-react';
import type { PurchaseOrder } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { PurchaseOrderPreview } from '../purchase-order/purchase-order-preview';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { receivePurchaseOrderAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';

function SearchPurchaseOrdersSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </CardHeader>
            <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                    <Skeleton className="h-10 flex-grow" />
                    <Skeleton className="h-10 w-full sm:w-[180px]" />
                </div>
                <Skeleton className="h-[60vh] w-full" />
            </CardContent>
        </Card>
    );
}

interface SearchPurchaseOrdersClientProps {
  warehouseId: string;
}

export function SearchPurchaseOrdersClient({ warehouseId }: SearchPurchaseOrdersClientProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);
  const { toast } = useToast();
  
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  const ordersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'purchaseOrders'), where('warehouseId', '==', warehouseId));
  }, [firestore, user, warehouseId]);

  const { data: initialOrders, isLoading: ordersLoading, error: ordersError } = useCollection<PurchaseOrder>(ordersQuery);
  const isLoading = isUserLoading || ordersLoading;

  useEffect(() => {
    if (ordersError) {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to load purchase orders: ${ordersError.message}` });
    }
  }, [ordersError, toast]);

  const filteredOrders = useMemo(() => {
    return (initialOrders || [])
      .filter(order => {
        if (statusFilter !== 'all' && order.status !== statusFilter) {
          return false;
        }
        if (searchTerm) {
          const lowerSearchTerm = searchTerm.toLowerCase();
          return (
            order.id.toLowerCase().includes(lowerSearchTerm) ||
            (order.items || []).some(item => item.itemName.toLowerCase().includes(lowerSearchTerm))
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [initialOrders, searchTerm, statusFilter]);

  const handleEdit = (orderId: string) => {
    router.push(`/warehouse/${warehouseId}/purchase-order?id=${orderId}`);
  };

  const handleReceiveOrder = async (orderId: string) => {
    const result = await receivePurchaseOrderAction(orderId, warehouseId);
    if (result.success) {
        toast({ title: t('adminDashboard.success'), description: result.message });
        // The real-time listener from useCollection will automatically update the UI.
    } else {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
    }
  };

  if (isLoading) {
      return <SearchPurchaseOrdersSkeleton />;
  }

  return (
    <Dialog onOpenChange={(isOpen) => !isOpen && setSelectedOrder(null)}>
      <Card>
        <CardHeader>
          <CardTitle>{t('search.purchaseOrderTitle')}</CardTitle>
          <CardDescription>{t('search.purchaseOrderDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('search.searchPlaceholderPO')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as any)}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder={t('search.status')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('search.allStatuses')}</SelectItem>
                <SelectItem value="pending">{t('search.statusPending')}</SelectItem>
                <SelectItem value="completed">{t('search.statusCompleted')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <ScrollArea className="h-[60vh] border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('purchaseOrder.noteNumber')}</TableHead>
                  <TableHead>{t('purchaseOrder.date')}</TableHead>
                  <TableHead>{t('search.status')}</TableHead>
                  <TableHead className="text-right">{t('adminDashboard.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono">{order.id}</TableCell>
                      <TableCell>{format(new Date(order.date), 'dd/MM/yyyy')}</TableCell>
                      <TableCell>
                        <Badge variant={order.status === 'pending' ? 'destructive' : 'secondary'} className={order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30' : 'bg-green-500/20 text-green-700 border-green-500/30'}>
                          {t(`search.status${order.status.charAt(0).toUpperCase() + order.status.slice(1)}`)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" onClick={() => setSelectedOrder(order)}>
                              <Eye className="mr-2 h-4 w-4" />
                              {t('search.view')}
                            </Button>
                          </DialogTrigger>
                          {order.status === 'pending' && (
                            <>
                                <Button variant="secondary" size="sm" onClick={() => handleEdit(order.id)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    {t('search.edit')}
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button size="sm">
                                            <PackageCheck className="mr-2 h-4 w-4" />
                                            {t('search.receiveOrder')}
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>{t('search.confirmReceptionTitle')}</AlertDialogTitle>
                                            <AlertDialogDescription>{t('search.confirmReceptionDesc', { id: order.id })}</AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => handleReceiveOrder(order.id)}>
                                                {t('search.confirmReception')}
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      {t('deliveryNote.noResults')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {selectedOrder && (
        <DialogContent className="max-w-4xl p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>{t('purchaseOrder.previewTitle')} N° {selectedOrder.id}</DialogTitle>
          </DialogHeader>
          <PurchaseOrderPreview note={selectedOrder} />
        </DialogContent>
      )}
    </Dialog>
  );
}
