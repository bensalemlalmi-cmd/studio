'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { SupplierInvoiceItem, Unit } from '@/lib/types';
import React, { useEffect } from 'react';
import { useLanguage } from '@/context/language-provider';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
    DialogClose,
  } from '@/components/ui/dialog';

const itemSchema = z.object({
  itemName: z.string().min(1, 'Item name is required'),
  category: z.string().min(1, 'Category is required'),
  reference: z.string().optional(),
  quantity: z.coerce.number().min(1, 'Quantity must be positive'),
  unit: z.string().min(1, 'Unit is required'),
  unitPrice: z.coerce.number().min(0, "Unit price can't be negative"),
  minStock: z.coerce.number().min(0, 'Min stock must be non-negative').optional(),
});

type ItemFormValues = z.infer<typeof itemSchema>;

interface InvoiceItemFormProps {
  item?: SupplierInvoiceItem;
  units: Unit[];
  onSave: (item: SupplierInvoiceItem) => void;
  children: React.ReactNode;
}

export function InvoiceItemForm({ item, units, onSave, children }: InvoiceItemFormProps) {
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);
  
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      itemName: item?.itemName || '',
      category: item?.category || '',
      reference: item?.reference || '',
      quantity: item?.quantity || 1,
      unit: item?.unit || 'Pièce',
      unitPrice: item?.unitPrice || 0,
      minStock: item?.minStock || 10,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset(item ? {
        itemName: item.itemName,
        category: item.category,
        reference: item.reference,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        minStock: item.minStock || 10,
      } : {
        itemName: '',
        category: '',
        reference: '',
        quantity: 1,
        unit: 'Pièce',
        unitPrice: 0,
        minStock: 10,
      });
    }
  }, [open, form, item]);

  const onSubmit = (values: ItemFormValues) => {
    const newItem: SupplierInvoiceItem = {
        id: item?.id || String(Date.now()),
        itemName: values.itemName,
        category: values.category,
        reference: values.reference || '',
        quantity: values.quantity,
        unit: values.unit,
        unitPrice: values.unitPrice,
        minStock: values.minStock,
        receptionHistory: item?.receptionHistory || [],
    };
    onSave(newItem);
    setOpen(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
            <DialogTitle>{item ? 'Modifier l\'article' : t('purchaseOrder.addItem')}</DialogTitle>
            <DialogDescription>{item ? 'Mettez à jour les détails de l\'article.' : 'Remplissez le formulaire pour ajouter un nouvel article à la facture.'}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="itemName"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('purchaseOrder.designation')}</FormLabel>
                        <FormControl>
                            <Input {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('purchaseOrder.category')}</FormLabel>
                        <FormControl>
                            <Input {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="reference"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('purchaseOrder.reference')}</FormLabel>
                        <FormControl>
                            <Input {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('purchaseOrder.quantity')}</FormLabel>
                        <FormControl>
                            <Input type="number" min="1" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                      control={form.control}
                      name="unit"
                      render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('itemForm.unitLabel')}</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('itemForm.selectUnit')} />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {units.map(unit => (
                                        <SelectItem key={unit.id} value={unit.name}>{unit.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                      )}
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <FormField
                    control={form.control}
                    name="unitPrice"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('purchaseOrder.unitPrice')}</FormLabel>
                        <FormControl>
                            <Input type="number" min="0" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <FormField
                        control={form.control}
                        name="minStock"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>{t('itemForm.minStockLabel')}</FormLabel>
                            <FormControl>
                                <Input type="number" min="0" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                
                 <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="secondary">{t('warehouse.cancel')}</Button>
                    </DialogClose>
                    <Button type="submit">{item ? t('itemForm.saveChanges') : t('purchaseOrder.addItemToNote')}</Button>
                </DialogFooter>
            </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
