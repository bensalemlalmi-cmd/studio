'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ScrollArea } from '@/components/ui/scroll-area';
import { addItemAction, editItemAction, generateDescriptionAction } from '@/app/actions';
import type { InventoryItem, Unit } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, Camera, CheckCircle, Printer, ChevronsUpDown, Cog, Check } from 'lucide-react';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useFormStatus } from 'react-dom';
import { useLanguage } from '@/context/language-provider';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
  } from '@/components/ui/dialog';
import { BarcodeScanner } from './barcode-scanner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { PrintableBarcodeDialog } from './printable-barcode';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { UnitManagementDialog } from './unit-management-dialog';

const createItemSchema = (oldQty: number = 0) => z.object({
  item_name: z.string().min(1, 'Item name is required'),
  category: z.string().min(1, 'Category is required'),
  ref: z.string().optional(),
  barcode: z.string().min(1, 'Barcode is required'),
  qty: z.coerce.number().min(0, 'Quantity must be non-negative'),
  pmp: z.coerce.number().min(0, 'Price must be non-negative'),
  new_stock_price: z.coerce.number().optional(),
  supplier: z.string().optional(),
  min_stock: z.coerce.number().min(0, 'Min. stock must be non-negative'),
  unit: z.string().min(1, 'Unit is required'),
  notes: z.string().optional(),
  image_path: z.string().optional(),
}).refine(data => {
    // This validation should only apply when increasing stock of an *existing* item.
    // An existing item will have oldQty > 0.
    if (data.qty > oldQty && oldQty > 0 && (data.new_stock_price === undefined || data.new_stock_price <= 0)) {
        return false;
    }
    return true;
}, {
    message: "Price for new units is required when increasing quantity.",
    path: ['new_stock_price'],
});


type ItemFormValues = z.infer<ReturnType<typeof createItemSchema>>;

interface ItemFormProps {
  item?: InventoryItem;
  warehouseName: string;
  warehouseId: string;
  onFormSubmit: () => void;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
  allItems: InventoryItem[];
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

const generateNextRef = (category: string, allItems: InventoryItem[]): string => {
  if (!category) return '';

  const categoryAbbr = category.substring(0, 3).toUpperCase();
  
  const itemsInCategory = allItems.filter(item => item.category && item.category.toUpperCase() === category.toUpperCase());

  let maxNum = 0;

  itemsInCategory.forEach(item => {
      if (item.ref && item.ref.startsWith(categoryAbbr + '-')) {
          const numPart = item.ref.substring(categoryAbbr.length + 1);
          const num = parseInt(numPart, 10);
          if (!isNaN(num) && num > maxNum) {
              maxNum = num;
          }
      }
  });

  const nextNum = maxNum + 1;
  const paddedNum = String(nextNum).padStart(3, '0');

  return `${categoryAbbr}-${paddedNum}`;
};

export function ItemForm({ item, warehouseName, warehouseId, onFormSubmit, userRole, units, allItems }: ItemFormProps) {
  const { t } = useLanguage();
  const [activeItem, setActiveItem] = useState<InventoryItem | null>(item || null);
  const [isStockAdditionMode, setIsStockAdditionMode] = useState(!!item);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [justAddedItem, setJustAddedItem] = useState<InventoryItem | null>(null);
  const [isCategoryPopoverOpen, setIsCategoryPopoverOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");


  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const itemSchema = useMemo(() => createItemSchema(activeItem?.qty), [activeItem]);

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      item_name: item?.item_name || '',
      category: item?.category || '',
      ref: item?.ref || '',
      barcode: item?.barcode || '',
      qty: item?.qty || 0,
      pmp: item?.pmp || 0,
      new_stock_price: 0,
      supplier: item?.supplier || '',
      min_stock: item?.min_stock || 10,
      unit: item?.unit || 'Pièce',
      notes: item?.notes || '',
      image_path: item?.image_path || '',
    },
  });
  
  const itemNameField = form.watch('item_name');
  const categoryValue = form.watch('category');
  const [imagePreview, setImagePreview] = useState<string | null>(item?.image_path || null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const existingCategories = useMemo(() => {
    const categories = new Set(allItems.map(item => item.category));
    return Array.from(categories).sort();
  }, [allItems]);

  const filteredCategories = useMemo(() => {
    if (categorySearch === "") return existingCategories;
    return existingCategories.filter(c => c.toLowerCase().includes(categorySearch.toLowerCase()));
  }, [categorySearch, existingCategories]);


  useEffect(() => {
    if (!isStockAdditionMode && categoryValue) {
      const newRef = generateNextRef(categoryValue, allItems);
      form.setValue('ref', newRef);
    }
  }, [categoryValue, isStockAdditionMode, allItems, form]);

  useEffect(() => {
    // This effect runs only on the client, preventing hydration mismatch
    if (!activeItem && !form.getValues('barcode')) {
      form.setValue('barcode', `BC${Date.now().toString().slice(-8)}`);
    }
  }, [activeItem, form]);

  const groupedSearchResults = useMemo(() => {
    if (!itemNameField || isStockAdditionMode) return {};
    const results = allItems.filter(i => 
      i.item_name.toLowerCase().includes(itemNameField.toLowerCase())
    );

    return results.reduce((acc, item) => {
      const category = item.category || t('warehouse.uncategorized');
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(item);
      return acc;
    }, {} as Record<string, InventoryItem[]>);

  }, [itemNameField, allItems, isStockAdditionMode, t]);

  const searchResultCategories = Object.keys(groupedSearchResults);


  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
            setIsSearchOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);


  const handleSelectExistingItem = (selected: InventoryItem) => {
    setActiveItem(selected);
    setIsStockAdditionMode(true);
    form.reset({
        item_name: selected.item_name,
        category: selected.category,
        ref: selected.ref || '',
        barcode: selected.barcode,
        qty: selected.qty,
        pmp: selected.pmp,
        new_stock_price: 0,
        supplier: selected.supplier || '',
        min_stock: selected.min_stock,
        unit: selected.unit,
        notes: selected.notes || '',
        image_path: selected.image_path || '',
    });
    setImagePreview(selected.image_path || null);
    setIsSearchOpen(false);
    toast({
        title: t('itemForm.itemExistsNote'),
    });
  };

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
    const action = activeItem ? editItemAction : addItemAction;
    const dataToSend = { ...values, warehouse: warehouseName };
    
    const result = activeItem 
        ? await editItemAction(activeItem.id, dataToSend) 
        : await addItemAction(dataToSend);
    
    if (result.success) {
      toast({
        title: t('adminDashboard.success'),
        description: result.message,
      });
      if (!activeItem && (result as any).item) {
        setJustAddedItem((result as any).item);
      } else {
        onFormSubmit();
      }
    } else {
      toast({
        variant: 'destructive',
        title: t('adminDashboard.error'),
        description: result.message,
      });
    }
  };
  
  const isAdmin = userRole === 'Admin';

  if (justAddedItem) {
    return (
      <>
        <div className="p-6 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
            <h3 className="mt-4 text-lg font-medium">{t('itemForm.addSuccessTitle')}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
                {t('itemForm.addSuccessDesc', { itemName: justAddedItem.item_name })}
            </p>
            <div className="mt-6">
                <PrintableBarcodeDialog item={justAddedItem}>
                    <Button className="w-full">
                        <Printer className="mr-2 h-4 w-4" />
                        {t('itemForm.printBarcode')}
                    </Button>
                </PrintableBarcodeDialog>
            </div>
             <div className="mt-2">
                <Button variant="outline" className="w-full" onClick={() => {
                    setJustAddedItem(null);
                    setActiveItem(null);
                    setIsStockAdditionMode(false);
                    form.reset({
                      item_name: '',
                      category: '',
                      ref: '',
                      barcode: `BC${Date.now().toString().slice(-8)}`,
                      qty: 0,
                      pmp: 0,
                      new_stock_price: 0,
                      supplier: '',
                      min_stock: 10,
                      unit: 'Pièce',
                      notes: '',
                      image_path: '',
                    });
                    setImagePreview(null);
                }}>
                    {t('itemForm.addAnother')}
                </Button>
            </div>
        </div>
        <DialogFooter className="p-4 pt-0 border-t bg-muted">
          <Button variant="ghost" onClick={onFormSubmit}>{t('itemForm.close')}</Button>
        </DialogFooter>
      </>
    )
  }
  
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
                   <div className="relative" ref={searchContainerRef}>
                      <FormControl>
                      <Input
                          {...field}
                          placeholder={t('itemForm.itemNamePlaceholder')}
                          readOnly={isStockAdditionMode}
                          onFocus={() => setIsSearchOpen(true)}
                          autoComplete="off"
                        />
                      </FormControl>
                       {isSearchOpen && !isStockAdditionMode && searchResultCategories.length > 0 && (
                        <div className="absolute top-full z-10 mt-1 w-full rounded-md border bg-popover text-popover-foreground shadow-lg">
                            <ul className="max-h-60 overflow-y-auto py-1">
                            {searchResultCategories.map(category => (
                                <li key={category}>
                                    <div className="px-3 py-1 text-xs font-semibold text-muted-foreground">{category}</div>
                                    <ul>
                                        {groupedSearchResults[category].map(res => (
                                            <li
                                            key={res.id}
                                            className="cursor-pointer px-3 py-2 text-sm hover:bg-accent pl-6"
                                            onMouseDown={() => handleSelectExistingItem(res)}
                                            >
                                            {res.item_name}
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            ))}
                            </ul>
                        </div>
                      )}
                    </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                    <FormItem className="flex flex-col">
                        <FormLabel>{t('itemForm.categoryLabel')}</FormLabel>
                        <Popover open={isCategoryPopoverOpen} onOpenChange={setIsCategoryPopoverOpen}>
                            <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        className={cn(
                                            "w-full justify-between",
                                            !field.value && "text-muted-foreground"
                                        )}
                                        disabled={isStockAdditionMode}
                                    >
                                        {field.value || t('itemForm.selectCategory')}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                <Command>
                                    <CommandInput
                                        placeholder={t('itemForm.searchCategory')}
                                        value={categorySearch}
                                        onValueChange={setCategorySearch}
                                    />
                                    <CommandList>
                                        <CommandEmpty>
                                            {categorySearch.length > 0 ? (
                                                <div className="p-1">
                                                    <Button
                                                        className="w-full text-left justify-start"
                                                        variant="ghost"
                                                        onMouseDown={(e) => {
                                                            e.preventDefault();
                                                            field.onChange(categorySearch);
                                                            setCategorySearch("");
                                                            setIsCategoryPopoverOpen(false);
                                                        }}
                                                    >
                                                        {t('itemForm.createCategory', { category: categorySearch })}
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="p-2 text-sm text-center text-muted-foreground">{t('itemForm.noCategoryFound')}</div>
                                            )}
                                        </CommandEmpty>
                                        <CommandGroup>
                                            {filteredCategories.map((category) => (
                                                <CommandItem
                                                    value={category}
                                                    key={category}
                                                    onSelect={(currentValue) => {
                                                        field.onChange(currentValue);
                                                        setCategorySearch("");
                                                        setIsCategoryPopoverOpen(false)
                                                    }}
                                                >
                                                    <Check className={cn("mr-2 h-4 w-4", category === field.value ? "opacity-100" : "opacity-0")} />
                                                    {category}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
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
                        <FormLabel>{isStockAdditionMode ? t('itemForm.newTotalQuantity') : t('itemForm.quantityLabel')}</FormLabel>
                        <FormControl>
                            <Input type="number" {...field} min={activeItem?.qty || 0} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
                />
                 <FormItem>
                    <FormLabel>{t('itemForm.unitLabel')}</FormLabel>
                    <div className="flex items-center gap-2">
                        <FormField
                            control={form.control}
                            name="unit"
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isStockAdditionMode}>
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
                            )}
                        />
                        <UnitManagementDialog units={units} warehouseId={warehouseId}>
                             <Button type="button" variant="outline" size="icon" className="shrink-0">
                                <Cog className="h-4 w-4"/>
                            </Button>
                        </UnitManagementDialog>
                    </div>
                    <FormMessage />
                </FormItem>
            </div>
             <div className="grid grid-cols-2 gap-4">
                 {isStockAdditionMode ? (
                    <>
                    <FormField
                        control={form.control}
                        name="pmp"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>{t('itemForm.currentPMP')}</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} readOnly />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="new_stock_price"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>{t('itemForm.priceForNewStock')}</FormLabel>
                            <FormControl>
                                <Input type="number" step="0.01" {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                    </>
                 ) : (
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
                 )}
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
                            <Input {...field} readOnly={isStockAdditionMode} />
                        </FormControl>
                        <BarcodeScanner onScan={(scannedValue) => form.setValue('barcode', scannedValue)}>
                            <Button type="button" variant="outline" size="icon" disabled={isStockAdditionMode}>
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
                            <Input placeholder={t('itemForm.referencePlaceholder')} {...field} readOnly />
                        </FormControl>
                         <FormDescription>
                            {t('itemForm.refAutoGenerated')}
                        </FormDescription>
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
          <SubmitButton isEdit={!!activeItem} />
        </div>
      </form>
    </Form>
  );
}

interface ItemFormDialogProps {
    children: React.ReactNode;
    item?: InventoryItem;
    warehouseName: string;
    warehouseId: string;
    userRole: 'Admin' | 'Employé';
    units: Unit[];
    allItems: InventoryItem[];
}

export function ItemFormDialog({ children, item, warehouseName, warehouseId, userRole, units, allItems }: ItemFormDialogProps) {
    const [open, setOpen] = useState(false);
    const { t } = useLanguage();
    const router = useRouter();

    const handleFormSubmit = () => {
        setOpen(false);
        router.refresh();
    };

    return (
        <Dialog open={open} onOpenChange={(isOpen) => {
            if (!isOpen) {
                // Refresh when dialog is closed, regardless of how it was closed
                router.refresh();
            }
            setOpen(isOpen);
        }}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[625px] p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle>{item ? t('itemForm.editTitle') : t('itemForm.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {item ? t('itemForm.editDescription') : t('itemForm.addDescription')}
                    </DialogDescription>
                </DialogHeader>
                <ItemForm 
                    item={item} 
                    warehouseName={warehouseName} 
                    warehouseId={warehouseId}
                    onFormSubmit={handleFormSubmit} 
                    userRole={userRole} 
                    units={units} 
                    allItems={allItems} 
                />
            </DialogContent>
        </Dialog>
    )
}
