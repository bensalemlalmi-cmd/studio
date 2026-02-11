
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PurchaseOrderItem, Unit, Vehicle } from '@/lib/types';
import React, { useEffect, useState } from 'react';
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
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '../ui/command';
import { ChevronsUpDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';

const itemSchema = z.object({
  itemName: z.string().min(1, 'Item name is required'),
  category: z.string().min(1, 'Category is required'),
  reference: z.string().optional(),
  quantity: z.coerce.number().min(1, 'Quantity must be positive'),
  unit: z.string().min(1, 'Unit is required'),
  vehicleRegistration: z.string().min(1, "L'immatriculation du véhicule est requise"),
});

type ItemFormValues = z.infer<typeof itemSchema>;

interface POItemFormProps {
  item?: PurchaseOrderItem;
  units: Unit[];
  vehicles: Vehicle[];
  onSave: (item: PurchaseOrderItem) => void;
  children: React.ReactNode;
}

export function POItemForm({ item, units, vehicles, onSave, children }: POItemFormProps) {
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);
  const [isVehiclePopoverOpen, setIsVehiclePopoverOpen] = useState(false);
  
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      itemName: item?.itemName || '',
      category: item?.category || '',
      reference: item?.reference || '',
      quantity: item?.quantity || 1,
      unit: item?.unit || 'Pièce',
      vehicleRegistration: item?.vehicleRegistration || '',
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
        vehicleRegistration: item.vehicleRegistration,
      } : {
        itemName: '',
        category: '',
        reference: '',
        quantity: 1,
        unit: 'Pièce',
        vehicleRegistration: '',
      });
    }
  }, [open, form, item]);

  const onSubmit = (values: ItemFormValues) => {
    const newItem: PurchaseOrderItem = {
        id: item?.id || String(Date.now()),
        ...values,
        reference: values.reference || '',
    };
    onSave(newItem);
    setOpen(false);
  };
  
  return (
    <Dialog modal={false} open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
            <DialogTitle>{item ? 'Modifier l\'article' : t('purchaseOrder.addItem')}</DialogTitle>
            <DialogDescription>{item ? 'Mettez à jour les détails de l\'article.' : 'Remplissez le formulaire pour ajouter un nouvel article à la commande.'}</DialogDescription>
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
                 <FormField
                    control={form.control}
                    name="vehicleRegistration"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>{t('deliveryNote.vehicleRegistration')}</FormLabel>
                        <Popover open={isVehiclePopoverOpen} onOpenChange={setIsVehiclePopoverOpen}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                  "w-full justify-between",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value
                                  ? vehicles.find(
                                      (v) => v.registrationNumber === field.value
                                    )?.registrationNumber
                                  : t('deliveryNote.selectVehicle')}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                                <CommandInput placeholder={t('deliveryNote.selectVehicle')} />
                                <CommandEmpty>{t('deliveryNote.noResults')}</CommandEmpty>
                                <CommandGroup>
                                    <ScrollArea className="h-48">
                                    {vehicles.map((v) => (
                                        <CommandItem
                                            key={v.id}
                                            value={v.registrationNumber}
                                            onSelect={() => {
                                                form.setValue("vehicleRegistration", v.registrationNumber);
                                                setIsVehiclePopoverOpen(false);
                                            }}
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                            }}
                                        >
                                            <Check
                                                className={cn(
                                                "mr-2 h-4 w-4",
                                                field.value === v.registrationNumber ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                            {v.registrationNumber} ({v.type})
                                        </CommandItem>
                                    ))}
                                    </ScrollArea>
                                </CommandGroup>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                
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
