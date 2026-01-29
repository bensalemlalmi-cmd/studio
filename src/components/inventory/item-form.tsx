'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { addItemAction, editItemAction, generateDescriptionAction } from '@/app/actions';
import type { InventoryItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useFormStatus } from 'react-dom';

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
});

type ItemFormValues = z.infer<typeof itemSchema>;

interface ItemFormProps {
  item?: InventoryItem;
  warehouseName: string;
  onFormSubmit: () => void;
}

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (isEdit ? 'Saving...' : 'Adding...') : (isEdit ? 'Save Changes' : 'Add Item')}
    </Button>
  );
}

export function ItemForm({ item, warehouseName, onFormSubmit }: ItemFormProps) {
  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      item_name: item?.item_name || '',
      category: item?.category || '',
      ref: item?.ref || '',
      barcode: item?.barcode || `BC${Date.now()}`,
      qty: item?.qty || 0,
      pmp: item?.pmp || 0,
      supplier: item?.supplier || '',
      min_stock: item?.min_stock || 0,
      unit: item?.unit || 'Pièce',
      notes: item?.notes || '',
    },
  });
  const { toast } = useToast();
  const router = useRouter();
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleGenerateDescription = async () => {
    const itemName = form.getValues('item_name');
    const category = form.getValues('category');
    if (!itemName || !category) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please enter an item name and category first.',
      });
      return;
    }
    setIsAiLoading(true);
    const result = await generateDescriptionAction(itemName, category);
    if (result.description) {
      form.setValue('notes', result.description);
      toast({
        title: 'Description Generated!',
        description: 'The AI-powered description has been added.',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.error || 'Could not generate description.',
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
      router.refresh(); // Reload data
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.message,
      });
    }
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <ScrollArea className="h-[60vh] p-1">
          <div className="space-y-4 p-4">
            <FormField
              control={form.control}
              name="item_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Filtre à huile" {...field} />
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
                  <FormLabel>Category *</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Filtres" {...field} />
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
                    <FormLabel>Quantity *</FormLabel>
                    <FormControl>
                        <Input type="number" {...field} />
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
                        <FormLabel>Unit *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a unit" />
                            </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Pièce">Pièce</SelectItem>
                                <SelectItem value="Kg">Kg</SelectItem>
                                <SelectItem value="Litre">Litre</SelectItem>
                                <SelectItem value="Mètre">Mètre</SelectItem>
                                <SelectItem value="Jeu">Jeu</SelectItem>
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
                        <FormLabel>Price (DA) *</FormLabel>
                        <FormControl>
                            <Input type="number" step="0.01" {...field} />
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
                        <FormLabel>Minimum Stock *</FormLabel>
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
                        <FormLabel>Barcode *</FormLabel>
                        <FormControl>
                            <Input {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                <FormField
                control={form.control}
                name="ref"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Reference</FormLabel>
                    <FormControl>
                        <Input placeholder="e.g., REF-001" {...field} />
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
                    <FormLabel>Supplier</FormLabel>
                    <FormControl>
                        <Input placeholder="e.g., Fournisseur A" {...field} />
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
                        <FormLabel>Description / Notes</FormLabel>
                        <Button type="button" size="sm" variant="outline" onClick={handleGenerateDescription} disabled={isAiLoading}>
                            <Sparkles className={`mr-2 h-4 w-4 ${isAiLoading ? 'animate-spin' : ''}`} />
                            {isAiLoading ? 'Generating...' : 'Generate with AI'}
                        </Button>
                    </div>
                  <FormControl>
                    <Textarea placeholder="Add any relevant notes or a description for the item." className="min-h-[100px]" {...field} />
                  </FormControl>
                  <FormMessage />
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


import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from '@/components/ui/dialog';
import React, { useState } from 'react';

interface ItemFormDialogProps {
    children: React.ReactNode;
    item?: InventoryItem;
    warehouseName: string;
}

export function ItemFormDialog({ children, item, warehouseName }: ItemFormDialogProps) {
    const [open, setOpen] = useState(false);
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[625px] p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle>{item ? 'Edit Item' : 'Add New Item'}</DialogTitle>
                    <DialogDescription>
                        {item ? 'Update the details of the existing item.' : 'Fill in the form to add a new item to the inventory.'}
                    </DialogDescription>
                </DialogHeader>
                <ItemForm item={item} warehouseName={warehouseName} onFormSubmit={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    )
}
