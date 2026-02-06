'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { SupplierInvoiceItem, Unit } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CalendarIcon, PlusCircle, Save, Trash2, Edit } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirestore, useUser, useCollection, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { collection, serverTimestamp } from 'firebase/firestore';
import { InvoiceItemForm } from './invoice-item-form';

interface InvoiceFormProps {
  warehouseId: string;
}

function InvoiceFormSkeleton() {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-3/4 mt-2" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
            <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
            <div className="space-y-2"><Skeleton className="h-5 w-16" /><Skeleton className="h-10 w-full" /></div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="space-y-1.5"><Skeleton className="h-7 w-48" /><Skeleton className="h-4 w-64" /></div>
          <Skeleton className="h-10 w-32" />
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-24 text-muted-foreground text-center border-2 border-dashed rounded-md"><p>{t('purchaseOrder.emptyNote')}</p></div>
        </CardContent>
      </Card>
      <div className="flex justify-end"><Skeleton className="h-10 w-36" /></div>
    </div>
  );
}

export function InvoiceForm({ warehouseId }: InvoiceFormProps) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  const [supplierName, setSupplierName] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState<Date>();
  const [items, setItems] = useState<SupplierInvoiceItem[]>([]);

  const unitsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'units');
  }, [firestore, user]);

  const { data: unitsData, isLoading: unitsLoading, error: unitsError } = useCollection<Unit>(unitsQuery);
  
  const units = unitsData || [];
  const isLoading = isUserLoading || unitsLoading;
  
  useEffect(() => {
    if (unitsError) toast({ variant: 'destructive', title: 'Error', description: unitsError.message });
  }, [unitsError, toast]);
  
  useEffect(() => {
    setInvoiceDate(new Date());
  }, []);

  const handleSaveItem = (item: SupplierInvoiceItem) => {
    setItems((prevItems) => {
      const existingItemIndex = prevItems.findIndex(i => i.id === item.id);
      if (existingItemIndex > -1) {
        const newItems = [...prevItems];
        newItems[existingItemIndex] = item;
        return newItems;
      }
      return [...prevItems, item];
    });
  };

  const handleRemoveItem = (id: string | number) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  };

  const handleSave = async () => {
    if (!supplierName || !invoiceNumber || !invoiceDate || items.length === 0) {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: t('login.allFieldsRequired') });
        return;
    }
    if (!firestore) return;

    const payload = {
        supplierName,
        invoiceNumber,
        invoiceDate,
        items,
        warehouseId,
        status: 'pending-reception',
    };

    addDocumentNonBlocking(collection(firestore, 'supplierInvoices'), payload);

    toast({ title: t('invoiceForm.saveSuccess') });
    router.push(`/warehouse/${warehouseId}/purchase-reception`);
    router.refresh();
  };
  
  const totalValue = items.reduce((sum, item) => sum + (item.quantity * (item.unitPrice || 0)), 0);

  if (isLoading) {
    return <InvoiceFormSkeleton />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('invoiceForm.title')}</CardTitle>
          <CardDescription>{t('invoiceForm.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('invoiceForm.supplierName')}</label>
              <Input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('invoiceForm.invoiceNumber')}</label>
              <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('invoiceForm.invoiceDate')}</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal" disabled={!invoiceDate}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {invoiceDate ? format(invoiceDate, 'PPP', { locale: language === 'fr' ? fr : undefined }) : "..."}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={invoiceDate} onSelect={(d) => d && setInvoiceDate(d)} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="space-y-1.5">
            <CardTitle>{t('purchaseOrder.addedItems')}</CardTitle>
            <CardDescription>{t('purchaseOrder.addedItemsDesc')}</CardDescription>
          </div>
          <InvoiceItemForm onSave={handleSaveItem} units={units}>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              {t('purchaseOrder.addItem')}
            </Button>
          </InvoiceItemForm>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
             <p className="text-muted-foreground text-center py-4">{t('purchaseOrder.emptyNote')}</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('purchaseOrder.designation')}</TableHead>
                    <TableHead className="text-center">{t('purchaseOrder.quantity')}</TableHead>
                    <TableHead className="text-right">{t('purchaseOrder.unitPrice')}</TableHead>
                    <TableHead className="text-right">{t('purchaseOrder.total')}</TableHead>
                    <TableHead className="w-[80px] text-right"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                          {item.itemName}
                          <p className="text-xs text-muted-foreground">{item.category} / {item.reference}</p>
                      </TableCell>
                      <TableCell className="text-center">{item.quantity} {item.unit}</TableCell>
                      <TableCell className="text-right">{(item.unitPrice || 0).toFixed(2)}</TableCell>
                      <TableCell className="text-right font-medium">{(item.quantity * (item.unitPrice || 0)).toFixed(2)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <InvoiceItemForm item={item} onSave={handleSaveItem} units={units}>
                            <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                          </InvoiceItemForm>
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleRemoveItem(item.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex justify-end mt-4 pt-4 border-t">
                  <div className="text-right">
                      <p className="text-muted-foreground">{t('purchaseOrder.grandTotal')}</p>
                      <p className="text-2xl font-bold">{totalValue.toFixed(2)} DA</p>
                  </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={items.length === 0 || !supplierName || !invoiceNumber || !invoiceDate}>
          <Save className="mr-2 h-4 w-4" />
          {t('invoiceForm.saveSuccess')}
        </Button>
      </div>
    </div>
  );
}
