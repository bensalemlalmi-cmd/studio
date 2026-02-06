'use client';

import React, { useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { PackageCheck } from 'lucide-react';
import type { PurchaseOrder } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';

function ReceptionListSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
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
  
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  const ordersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'purchaseOrders'), 
        where('warehouseId', '==', warehouseId),
        where('status', 'in', ['pending', 'partially-received'])
    );
  }, [firestore, user, warehouseId]);

  const { data: ordersData, isLoading: ordersLoading, error: ordersError } = useCollection<PurchaseOrder>(ordersQuery);
  const isLoading = isUserLoading || ordersLoading;

  useEffect(() => {
    if (ordersError) {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to load purchase orders: ${ordersError.message}` });
    }
  }, [ordersError, toast]);
  
  const sortedOrders = useMemo(() => {
    return (ordersData || []).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [ordersData]);

  if (isLoading) {
      return <ReceptionListSkeleton />;
  }

  return (
    <Card>
    <CardHeader>
        <CardTitle>{t('reception.title')}</CardTitle>
        <CardDescription>{t('reception.description')}</CardDescription>
    </CardHeader>
    <CardContent>
        <ScrollArea className="h-[65vh] border rounded-md">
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
            {sortedOrders.length > 0 ? (
                sortedOrders.map((order) => (
                <TableRow key={order.id}>
                    <TableCell className="font-mono">{order.id}</TableCell>
                    <TableCell>{format(new Date(order.date), 'dd/MM/yyyy')}</TableCell>
                    <TableCell>
                    <Badge variant={order.status === 'pending' ? 'destructive' : 'secondary'} className={order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30' : 'bg-blue-500/20 text-blue-700 border-blue-500/30'}>
                        {t(`search.status${order.status.charAt(0).toUpperCase() + order.status.slice(1).replace('-r','R')}`)}
                    </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                        <Link href={`/warehouse/${warehouseId}/purchase-reception/${order.id}`} passHref>
                            <Button size="sm">
                                <PackageCheck className="mr-2 h-4 w-4" />
                                {t('reception.receiveButton')}
                            </Button>
                        </Link>
                    </TableCell>
                </TableRow>
                ))
            ) : (
                <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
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
