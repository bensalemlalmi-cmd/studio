'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { addItemAction, editItemAction, generateDescriptionAction } from '@/app/actions';
import type { InventoryItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, Camera } from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { useLanguage } from '@/context/language-provider';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from '@/components/ui/dialog';
import { BarcodeScanner } from './barcode-scanner';

const itemSchema = z.object({
  item_name: z.string().min(1, 'Item name is required'),
  category: z.string().min(1, 'Category is required'),
  ref: z.string().optional(),
  barcode: z.string().min(1, 'Barcode is required'),
  qty: z.coerce.number().min(0, 'Quantity must be non-negative'),
  pmp: z.coerce.number().min(0, 'Price must be non-negative'),
  supplier: z.string().optional(),
  min_stock: z.coerce.number().min(0, 'Min. stock must be non-negative'),
  unit: z.string().min(1, 'Unit is required'),
  notes: z.string().optional(),
  image_path: z.string().optional(),
});

type ItemFormValues = z.infer<typeof itemSchema>;

interface ItemFormProps {
  item?: InventoryItem;
  warehouseName: string;
  onFormSubmit: () => void;
  userRole: 'Admin' | 'Employé';
}

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  const { t } = useLanguage();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (isEdit ? t('itemForm.saving') : t('itemForm.adding')) : (isEdit ? t('itemForm.saveChanges') : t('itemForm.addItem'))}
    </Button>
  );
}

export function ItemForm({ item, warehouseName, onFormSubmit, userRole }: ItemFormProps) {
  const { t } = useLanguage();
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      item_name: item?.item_name || '',
      category: item?.category || '',
      ref: item?.ref || '',
      barcode: item?.barcode || '',
      qty: item?.qty || 0,
      pmp: item?.pmp || 0,
      supplier: item?.supplier || '',
      min_stock: item?.min_stock || 0,
      unit: item?.unit || 'Pièce',
      notes: item?.notes || '',
      image_path: item?.image_path || '',
    },
  });
  const { toast } = useToast();
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(item?.image_path || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // This effect runs only on the client, preventing hydration mismatch
    if (!item && !form.getValues('barcode')) {
      form.setValue('barcode', `BC${Date.now()}`);
    }
  }, [item, form]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            setImagePreview(result);
            form.setValue('image_path', result);
        };
        reader.readAsDataURL(file);
    }
  };

  const handleGenerateDescription = async () => {
    const itemName = form.getValues('item_name');
    const category = form.getValues('category');
    if (!itemName || !category) {
      toast({
        variant: 'destructive',
        title: t('itemForm.missingInfo'),
        description: t('itemForm.missingInfoDesc'),
      });
      return;
    }
    setIsAiLoading(true);
    const result = await generateDescriptionAction(itemName, category);
    if (result.description) {
      form.setValue('notes', result.description);
      toast({
        title: t('itemForm.descriptionGenerated'),
        description: t('itemForm.descriptionGeneratedDesc'),
      });
    } else {
      toast({
        variant: 'destructive',
        title: t('itemForm.error'),
        description: result.error || t('itemForm.generateError'),
      });
    }
    setIsAiLoading(false);
  };

  const onSubmit = async (values: ItemFormValues) => {
    const action = item ? editItemAction : addItemAction;
    const result = item ? await action(item.id, { ...values, warehouse: warehouseName }) : await action({ ...values, warehouse: warehouseName });
    
    if (result.success) {
      toast({
        title: 'Success',
        description: result.message,
      });
      onFormSubmit(); // Close dialog
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.message,
      });
    }
  };

  const units = [
    { value: 'Pièce', label: t('units.piece') },
    { value: 'Kg', label: t('units.kg') },
    { value: 'Litre', label: t('units.litre') },
    { value: 'Mètre', label: t('units.meter') },
    { value: 'Jeu', label: t('units.set') },
  ];
  
  const isAdmin = userRole === 'Admin';
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <ScrollArea className="h-[60vh] p-1">
          <div className="space-y-4 p-4">
            <FormItem>
                <FormLabel>{t('itemForm.imageLabel')}</FormLabel>
                <div className="flex items-center gap-4">
                    <div className="relative h-24 w-24 flex-shrink-0 border rounded-md overflow-hidden bg-muted">
                        <Image
                            src={imagePreview || 'https://placehold.co/200x200/e2e8f0/64748b'}
                            alt={form.getValues('item_name') || "Item image"}
                            fill
                            className="object-cover"
                        />
                    </div>
                    <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                        <Camera className="mr-2 h-4 w-4" />
                        {t('itemForm.uploadImage')}
                    </Button>
                    <input 
                        type="file" 
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/*"
                        capture="environment"
                        onChange={handleImageChange}
                    />
                </div>
            </FormItem>
            <FormField
              control={form.control}
              name="item_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('itemForm.itemNameLabel')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('itemForm.itemNamePlaceholder')} {...field} />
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
                  <FormLabel>{t('itemForm.categoryLabel')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('itemForm.categoryPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="qty"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>{t('itemForm.quantityLabel')}</FormLabel>
                    <FormControl>
                        <Input type="number" {...field} readOnly={!isAdmin} />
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
                                    <SelectItem key={unit.value} value={unit.value}>{unit.label}</SelectItem>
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
                    name="pmp"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('itemForm.priceLabel')}</FormLabel>
                        <FormControl>
                            <Input type="number" step="0.01" {...field} readOnly={!isAdmin} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
                 <FormField
                    control={form.control}
                    name="min_stock"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>{t('itemForm.minStockLabel')}</FormLabel>
                        <FormControl>
                            <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="barcode"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>{t('itemForm.barcodeLabel')}</FormLabel>
                    <div className="flex gap-2 items-center">
                        <FormControl>
                            <Input {...field} />
                        </FormControl>
                        <BarcodeScanner onScan={(scannedValue) => form.setValue('barcode', scannedValue)}>
                            <Button type="button" variant="outline" size="icon">
                                <Camera className="h-4 w-4" />
                                <span className="sr-only">Scan Barcode</span>
                            </Button>
                        </BarcodeScanner>
                    </div>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="ref"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>{t('itemForm.referenceLabel')}</FormLabel>
                    <FormControl>
                        <Input placeholder={t('itemForm.referencePlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
             <FormField
                control={form.control}
                name="supplier"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>{t('itemForm.supplierLabel')}</FormLabel>
                    <FormControl>
                        <Input placeholder={t('itemForm.supplierPlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                    <div className="flex items-center justify-between">
                        <FormLabel>{t('itemForm.notesLabel')}</FormLabel>
                        <Button type="button" size="sm" variant="outline" onClick={handleGenerateDescription} disabled={isAiLoading}>
                            <Sparkles className={`mr-2 h-4 w-4 ${isAiLoading ? 'animate-spin' : ''}`} />
                            {isAiLoading ? t('itemForm.generating') : t('itemForm.generateWithAI')}
                        </Button>
                    </div>
                  <FormControl>
                    <Textarea placeholder={t('itemForm.notesPlaceholder')} className="min-h-[100px]" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="image_path"
              render={({ field }) => (
                <FormItem className="hidden">
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>
        </ScrollArea>
        <div className="flex justify-end p-4 border-t">
          <SubmitButton isEdit={!!item} />
        </div>
      </form>
    </Form>
  );
}

interface ItemFormDialogProps {
    children: React.ReactNode;
    item?: InventoryItem;
    warehouseName: string;
    userRole: 'Admin' | 'Employé';
}

export function ItemFormDialog({ children, item, warehouseName, userRole }: ItemFormDialogProps) {
    const [open, setOpen] = useState(false);
    const { t } = useLanguage();
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[625px] p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle>{item ? t('itemForm.editTitle') : t('itemForm.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {item ? t('itemForm.editDescription') : t('itemForm.addDescription')}
                    </DialogDescription>
                </DialogHeader>
                <ItemForm item={item} warehouseName={warehouseName} onFormSubmit={() => setOpen(false)} userRole={userRole} />
            </DialogContent>
        </Dialog>
    )
}
