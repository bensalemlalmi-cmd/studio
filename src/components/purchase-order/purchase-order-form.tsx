'use client';

import React, { useState, useEffect } from 'react';
import type { PurchaseOrder, PurchaseOrderItem, Unit } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CalendarIcon, PlusCircle, Save, Trash2, Edit } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { savePurchaseOrderAction } from '@/app/actions';
import { POItemForm } from './po-item-form';
import { PurchaseOrderPreview } from './purchase-order-preview';
import { Skeleton } from '@/components/ui/skeleton';

interface PurchaseOrderFormProps {
  units: Unit[];
  warehouseName: string;
  warehouseId: string;
  noteNumber: string;
  existingOrder?: PurchaseOrder | null;
}

export function PurchaseOrderForm({ units, warehouseName, warehouseId, noteNumber, existingOrder }: PurchaseOrderFormProps) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  
  const [date, setDate] = useState<Date>();
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [savedNote, setSavedNote] = useState<PurchaseOrder | null>(null);
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
    
    if (existingOrder) {
        setDate(new Date(existingOrder.date));
        setItems(existingOrder.items);
    } else {
        setDate(new Date());
        // Client-side only effect to pre-fill from localStorage
        const prefillData = localStorage.getItem('po_prefill_items');
        if (prefillData) {
            try {
                const prefillItems: Omit<PurchaseOrderItem, 'id'>[] = JSON.parse(prefillData);
                const newItems = prefillItems.map((item, index) => ({
                    ...item,
                    id: Date.now() + index, // Ensure unique ID for the form state
                }));
                setItems(currentItems => [...currentItems, ...newItems]);
                localStorage.removeItem('po_prefill_items');
            } catch (e) {
                console.error("Failed to parse pre-fill data for PO:", e);
                localStorage.removeItem('po_prefill_items'); // Clear invalid data
            }
        }
    }
  }, [existingOrder]);

  const handleSaveItem = (item: PurchaseOrderItem) => {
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

  const handleRemoveItem = (id: number) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  };

  const handleSave = async () => {
    if (!date || items.length === 0) return;

    const result = await savePurchaseOrderAction({
        noteNumber: noteNumber,
        date,
        items,
        warehouseId,
    });

    if (result.success) {
        toast({ title: t('adminDashboard.success'), description: existingOrder ? t('search.editSuccess') : t('purchaseOrder.saveSuccess') });
        setSavedNote({ id: noteNumber, date, items });
        setIsPreviewOpen(true);
    } else {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message || t('purchaseOrder.saveError') });
    }
  };

  if (!isClient) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-3/4 mt-2" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-10 w-32" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center h-24 text-muted-foreground text-center border-2 border-dashed rounded-md">
              <p>{t('purchaseOrder.emptyNote')}</p>
            </div>
          </CardContent>
        </Card>
        <div className="flex justify-end">
          <Skeleton className="h-10 w-48" />
        </div>
      </div>
    );
  }


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{existingOrder ? t('search.editPO') : t('purchaseOrder.title')}</CardTitle>
          <CardDescription>{existingOrder ? t('search.editPODesc') : t('purchaseOrder.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('purchaseOrder.noteNumber')}</label>
              <Input value={noteNumber} readOnly disabled />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('purchaseOrder.date')}</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal" disabled={!date}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'PPP', { locale: language === 'fr' ? fr : undefined }) : "..."}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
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
            <CardDescription>{t('purchaseOrder.emptyNote')}</CardDescription>
          </div>
          <POItemForm onSave={handleSaveItem} units={units}>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              {t('purchaseOrder.addItem')}
            </Button>
          </POItemForm>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
             <p className="text-muted-foreground text-center py-4">{t('purchaseOrder.emptyNote')}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('purchaseOrder.designation')}</TableHead>
                  <TableHead className="text-center">{t('purchaseOrder.quantity')}</TableHead>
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
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <POItemForm item={item} onSave={handleSaveItem} units={units}>
                          <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                        </POItemForm>
                        <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleRemoveItem(item.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button disabled={items.length === 0 || !date}>
                  <Save className="mr-2 h-4 w-4" />
                  {existingOrder ? t('itemForm.saveChanges') : t('purchaseOrder.saveAndPreview')}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{existingOrder ? t('search.confirmEditTitle') : t('purchaseOrder.confirmSaveTitle')}</AlertDialogTitle>
                    <AlertDialogDescription>{existingOrder ? t('search.confirmEditDesc') : t('purchaseOrder.confirmSaveDesc')}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleSave}>{t('purchaseOrder.confirm')}</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
            <DialogContent className="max-w-4xl p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle>{t('purchaseOrder.previewTitle')}</DialogTitle>
                </DialogHeader>
                {savedNote && <PurchaseOrderPreview note={savedNote} />}
            </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
