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
import { Search, Eye, Edit } from 'lucide-react';
import type { PurchaseOrder } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { PurchaseOrderPreview } from '../purchase-order/purchase-order-preview';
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
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'partially-received' | 'completed'>('all');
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
  
  const statusMap: Record<PurchaseOrder['status'], { text: string; className: string; }> = {
    pending: { text: t('search.statusPending'), className: 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30' },
    'partially-received': { text: t('search.statusPartiallyReceived'), className: 'bg-blue-500/20 text-blue-700 border-blue-500/30' },
    completed: { text: t('search.statusCompleted'), className: 'bg-green-500/20 text-green-700 border-green-500/30' }
  };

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
      .sort((a, b) => {
        const dateA = a.date ? (a.date as any).toDate() : new Date(0);
        const dateB = b.date ? (b.date as any).toDate() : new Date(0);
        return dateB.getTime() - dateA.getTime();
      });
  }, [initialOrders, searchTerm, statusFilter]);

  const handleEdit = (orderId: string) => {
    router.push(`/warehouse/${warehouseId}/purchase-order?id=${orderId}`);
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
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder={t('search.status')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('search.allStatuses')}</SelectItem>
                <SelectItem value="pending">{t('search.statusPending')}</SelectItem>
                <SelectItem value="partially-received">{t('search.statusPartiallyReceived')}</SelectItem>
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
                  filteredOrders.map((order) => {
                    const statusInfo = statusMap[order.status];
                    return (
                        <TableRow key={order.id}>
                            <TableCell className="font-mono">{order.id}</TableCell>
                            <TableCell>{order.date ? format((order.date as any).toDate(), 'dd/MM/yyyy') : ''}</TableCell>
                            <TableCell>
                                <Badge variant={'secondary'} className={statusInfo.className}>
                                    {statusInfo.text}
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
                                    <Button variant="secondary" size="sm" onClick={() => handleEdit(order.id)}>
                                        <Edit className="mr-2 h-4 w-4" />
                                        {t('search.edit')}
                                    </Button>
                                )}
                                </div>
                            </TableCell>
                        </TableRow>
                    )
                  })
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
