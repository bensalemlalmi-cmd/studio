'use client';

import React, { useState, useEffect, useActionState, useRef } from 'react';
import type { Supplier, PurchaseOrder, PurchaseOrderItem } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { CalendarIcon, Cog, PlusCircle, Save, Trash2, Edit } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { addSupplierAction, deleteSupplierAction, savePurchaseOrderAction } from '@/app/actions';
import { POItemForm } from './po-item-form';
import { PurchaseOrderPreview } from './purchase-order-preview';


function ManageSuppliersDialog({ suppliers, warehouseId }: { suppliers: Supplier[], warehouseId: string }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [addState, addAction] = useActionState(addSupplierAction, { success: false, message: '', errors: {} });
  const addFormRef = useRef<HTMLFormElement>(null);
  
  useEffect(() => {
    if (addState?.success) {
        toast({ title: t('adminDashboard.success'), description: addState.message });
        addFormRef.current?.reset();
    } else if (addState?.message && !addState.errors) {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: addState.message });
    }
  }, [addState, toast, t]);

  const handleDelete = async (id: number) => {
    const result = await deleteSupplierAction(id, warehouseId);
    if (result.success) {
        toast({ title: t('adminDashboard.success'), description: result.message });
    } else {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
    }
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{t('supplierManagement.title')}</DialogTitle>
        <DialogDescription>{t('supplierManagement.description')}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <form action={addAction} ref={addFormRef} className="flex gap-2">
            <Input name="name" placeholder={t('supplierManagement.name')} required />
            <input type="hidden" name="warehouseId" value={warehouseId} />
            <Button type="submit" size="icon"><PlusCircle className="h-4 w-4" /></Button>
        </form>
        {addState?.errors?.name && <p className="text-sm text-destructive mt-1">{addState.errors.name[0]}</p>}
        
        <ScrollArea className="h-64 border rounded-md p-2">
            {suppliers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">{t('supplierManagement.noSuppliers')}</p>
            ) : (
                <div className="space-y-2">
                    {suppliers.map((s) => (
                        <div key={s.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                            <span className="text-sm">{s.name}</span>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>{t('supplierManagement.deleteTitle')}</AlertDialogTitle>
                                        <AlertDialogDescription>{t('supplierManagement.deleteDesc')} <strong>{s.name}</strong>?</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(s.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    ))}
                </div>
            )}
        </ScrollArea>
      </div>
    </DialogContent>
  );
}

interface PurchaseOrderFormProps {
  suppliers: Supplier[];
  warehouseName: string;
  warehouseId: string;
  noteNumber: string;
}

export function PurchaseOrderForm({ suppliers, warehouseName, warehouseId, noteNumber }: PurchaseOrderFormProps) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  
  const [date, setDate] = useState<Date>();
  const [supplier, setSupplier] = useState<string>('');
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isManageSuppliersOpen, setIsManageSuppliersOpen] = useState(false);
  const [savedNote, setSavedNote] = useState<PurchaseOrder | null>(null);
  
  useEffect(() => {
    setDate(new Date());
  }, []);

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

  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  const handleSave = async () => {
    if (!date || !supplier || items.length === 0) return;

    const result = await savePurchaseOrderAction({
        noteNumber: noteNumber,
        date,
        supplier,
        items,
        warehouseId,
    });

    if (result.success) {
        toast({ title: t('adminDashboard.success'), description: t('purchaseOrder.saveSuccess') });
        setSavedNote({ id: noteNumber, date, supplierName: supplier, items });
        setIsPreviewOpen(true);
    } else {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message || t('purchaseOrder.saveError') });
    }
  };


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('purchaseOrder.title')}</CardTitle>
          <CardDescription>{t('purchaseOrder.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('purchaseOrder.supplier')}</label>
              <div className="flex gap-2">
                <Select onValueChange={setSupplier} value={supplier}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('purchaseOrder.selectSupplier')} />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={s.name}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Dialog open={isManageSuppliersOpen} onOpenChange={setIsManageSuppliersOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="icon">
                            <Cog className="h-4 w-4" />
                        </Button>
                    </DialogTrigger>
                    <ManageSuppliersDialog 
                        suppliers={suppliers} 
                        warehouseId={warehouseId} 
                    />
                </Dialog>
              </div>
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
          <POItemForm onSave={handleSaveItem}>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              {t('purchaseOrder.addItem')}
            </Button>
          </POItemForm>
        </CardHeader>
        <CardContent>
          {items.length > 0 && (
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
                    <TableCell className="text-center">{item.quantity} {t(`units.${item.unit.toLowerCase()}`)}</TableCell>
                    <TableCell className="text-right font-mono">{(item.unitPrice).toFixed(2)}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{(item.quantity * item.unitPrice).toFixed(2)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <POItemForm item={item} onSave={handleSaveItem}>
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
          <div className="mt-4 flex justify-end items-center gap-4 border-t pt-4">
            <span className="text-sm text-muted-foreground">{t('purchaseOrder.total')} (DA)</span>
            <span className="text-xl font-bold">{totalAmount.toFixed(2)}</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button disabled={items.length === 0 || !supplier || !date}>
                  <Save className="mr-2 h-4 w-4" />
                  {t('purchaseOrder.saveAndPreview')}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{t('purchaseOrder.confirmSaveTitle')}</AlertDialogTitle>
                    <AlertDialogDescription>{t('purchaseOrder.confirmSaveDesc')}</AlertDialogDescription>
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
