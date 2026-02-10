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
import type { InventoryItem, Unit } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, Camera, CheckCircle, Printer, Cog, Plus, Smartphone } from 'lucide-react';
import React, { useState, useEffect, useRef, useMemo } from 'react';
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
import { BarcodeScanner } from './barcode-scanner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { PrintableBarcodeDialog } from './printable-barcode';
import { UnitManagementDialog } from './unit-management-dialog';
import { Label } from '../ui/label';
import { CategoryManagementDialog } from './category-management-dialog';
import { useFirestore, useUser, addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, addDoc } from 'firebase/firestore';
import { generateImageAction } from '@/app/actions';
import { PhoneCaptureDialog } from './phone-capture-dialog';
import { useIsMobile } from '@/hooks/use-mobile';


const createItemSchema = (oldQty: number = 0) => z.object({
  itemName: z.string().min(1, 'Item name is required'),
  brand: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  ref: z.string().optional(),
  barcode: z.string().min(1, 'Barcode is required'),
  qty: z.coerce.number().min(0, 'Quantity must be non-negative'),
  pmp: z.coerce.number().min(0, 'Price must be non-negative'),
  newStockPrice: z.coerce.number().optional(),
  supplier: z.string().optional(),
  minStock: z.coerce.number().min(0, 'Min. stock must be non-negative'),
  unit: z.string().min(1, 'Unit is required'),
  notes: z.string().optional(),
  imagePath: z.string().optional(),
  imageHint: z.string().optional(),
}).refine(data => {
    if (data.qty > oldQty && oldQty > 0 && (data.newStockPrice === undefined || data.newStockPrice <= 0)) {
        return false;
    }
    return true;
}, {
    message: "Price for new units is required when increasing quantity.",
    path: ['newStockPrice'],
});


type ItemFormValues = z.infer<ReturnType<typeof createItemSchema>>;

function AddCategoryDialog({ onCategoryAdded, disabled }: { onCategoryAdded: (newCategory: string) => void, disabled?: boolean }) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    const handleAdd = () => {
        if (newCategoryName.trim()) {
            onCategoryAdded(newCategoryName.trim());
            setNewCategoryName("");
            setOpen(false);
        }
    };
    
    useEffect(() => {
        if (open) {
            // setTimeout to allow dialog to render before focusing
            setTimeout(() => {
                inputRef.current?.focus();
            }, 100);
        }
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline" size="icon" className="shrink-0" disabled={disabled}>
                    <Plus className="h-4 w-4" />
                    <span className="sr-only">{t('itemForm.createCategory', { category: '' })}</span>
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('itemForm.createCategory', { category: '' })}</DialogTitle>
                    <DialogDescription>{t('itemForm.addDescription')}</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="new-category-name">{t('itemForm.categoryLabel')}</Label>
                        <Input
                            id="new-category-name"
                            ref={inputRef}
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            placeholder={t('itemForm.categoryPlaceholder')}
                            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" onClick={handleAdd}>{t('adminDashboard.add')}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface ItemFormProps {
  item?: InventoryItem;
  warehouseName: string;
  warehouseId: string;
  onFormSubmit?: () => void;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
  allItems: InventoryItem[];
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
  const isMobile = useIsMobile();
  const { t } = useLanguage();
  const firestore = useFirestore();
  const { user } = useUser();
  const [activeItem, setActiveItem] = useState<InventoryItem | null>(item || null);
  const [isStockAdditionMode, setIsStockAdditionMode] = useState(!!item?.id);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [justAddedItem, setJustAddedItem] = useState<InventoryItem | null>(null);
  const [captureSessionId, setCaptureSessionId] = useState<string | null>(null);
  const router = useRouter();

  const existingCategories = useMemo(() => Array.from(new Set(allItems.map(i => i.category))).sort(), [allItems]);
  const [localCategories, setLocalCategories] = useState<string[]>(existingCategories);

   useEffect(() => {
    setLocalCategories(existingCategories);
  }, [existingCategories]);

  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const itemSchema = useMemo(() => createItemSchema(activeItem?.qty), [activeItem]);

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      itemName: item?.itemName || '',
      brand: item?.brand || '',
      category: item?.category || '',
      ref: item?.ref || '',
      barcode: item?.barcode || '',
      qty: item?.qty || 0,
      pmp: item?.pmp || 0,
      newStockPrice: 0,
      supplier: item?.supplier || '',
      minStock: item?.minStock || 10,
      unit: item?.unit || 'Pièce',
      notes: item?.notes || '',
      imagePath: item?.imagePath || '',
      imageHint: item?.imageHint || '',
    },
  });
  
  const itemNameField = form.watch('itemName');
  const categoryValue = form.watch('category');
  const [imagePreview, setImagePreview] = useState<string | null>(item?.imagePath || null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  useEffect(() => {
    const isAddingVariant = !!item && !item.id;
    if (!isStockAdditionMode && !isAddingVariant && categoryValue) {
      const newRef = generateNextRef(categoryValue, allItems);
      form.setValue('ref', newRef);
    }
  }, [categoryValue, isStockAdditionMode, item, allItems, form]);

  useEffect(() => {
    // This condition handles both new items and new variants.
    // A new variant is passed with a blank id.
    if (!item?.id && !form.getValues('barcode')) {
      form.setValue('barcode', `BC${Date.now().toString().slice(-6)}`);
    }
  }, [item, form]);

  const groupedSearchResults = useMemo(() => {
    if (!itemNameField || isStockAdditionMode) return {};
    const lowerCaseTerm = itemNameField.toLowerCase();
    const results = allItems.filter(i => 
      i.itemName.toLowerCase().includes(lowerCaseTerm) ||
      (i.brand || '').toLowerCase().includes(lowerCaseTerm)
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
        itemName: selected.itemName,
        brand: selected.brand || '',
        category: selected.category,
        ref: selected.ref || '',
        barcode: selected.barcode,
        qty: selected.qty,
        pmp: selected.pmp,
        newStockPrice: 0,
        supplier: selected.supplier || '',
        minStock: selected.minStock,
        unit: selected.unit,
        notes: selected.notes || '',
        imagePath: selected.imagePath || '',
        imageHint: selected.imageHint || '',
    });
    setImagePreview(selected.imagePath || null);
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
            form.setValue('imagePath', result);
        };
        reader.readAsDataURL(file);
    }
  };

  const handleGenerateDescription = async () => {
    toast({
        variant: 'destructive',
        title: 'Feature unavailable',
        description: 'AI description generation is temporarily disabled.'
    });
  };

  const handleGenerateImage = async () => {
    const itemName = form.getValues('itemName');
    const category = form.getValues('category');

    if (!itemName || !category) {
        toast({
            variant: 'destructive',
            title: t('itemForm.missingInfo'),
            description: t('itemForm.missingInfoDesc'),
        });
        return;
    }
    
    setIsGeneratingImage(true);
    const result = await generateImageAction(itemName, category);
    setIsGeneratingImage(false);

    if (result.success && result.data) {
        form.setValue('imagePath', result.data.imageDataUri, { shouldValidate: true });
        form.setValue('imageHint', result.data.imageHint, { shouldValidate: true });
        setImagePreview(result.data.imageDataUri);
        toast({
            title: t('itemForm.imageGenerated'),
            description: t('itemForm.imageGeneratedDesc'),
        });
    } else {
        const description = result.message === 'MISSING_API_KEY'
            ? t('itemForm.missingApiKeyError')
            : result.message || t('itemForm.generateImageError');

        toast({
            variant: 'destructive',
            title: t('itemForm.error'),
            description: description,
        });
    }
  }

  const handleInitiatePhoneCapture = async () => {
    if (!firestore || !user) {
        toast({ variant: 'destructive', title: t('error'), description: 'User or database not available.' });
        return;
    }
    const sessionsCollection = collection(firestore, 'image-capture-sessions');
    try {
        const newSessionRef = await addDoc(sessionsCollection, {
            userId: user.uid,
            status: 'pending',
            createdAt: new Date().toISOString(),
        });
        setCaptureSessionId(newSessionRef.id);
    } catch(e) {
        console.error("Failed to create capture session:", e);
        toast({ variant: 'destructive', title: t('error'), description: 'Could not start phone capture session.' });
    }
  }

  const handlePhoneCaptureComplete = (imageDataUri: string) => {
    setImagePreview(imageDataUri);
    form.setValue('imagePath', imageDataUri, { shouldValidate: true });
    form.setValue('imageHint', 'phone capture');
    toast({ title: t('phoneCapture.imageReceivedTitle') });
  }

  const onSubmit = (values: ItemFormValues) => {
    const dataToSend: { [key: string]: any } = { 
        ...values,
        brand: values.brand ? values.brand : '',
        category: values.category.trim(),
        warehouse: warehouseName
    };

    if (activeItem && activeItem.id) { // Edit or Add Stock
        const itemRef = doc(firestore, 'inventoryItems', activeItem.id);
        let dataToUpdate: { [key: string]: any } = {
            ...dataToSend
        };

        if (values.qty > activeItem.qty) {
            const oldQty = activeItem.qty;
            const oldPmp = activeItem.pmp;
            const newStockQty = values.qty - oldQty;
            const newStockPrice = values.newStockPrice || 0;
            
            if (values.qty > 0) {
                const newPmp = ((oldQty * oldPmp) + (newStockQty * newStockPrice)) / values.qty;
                dataToUpdate.pmp = newPmp;
            }
        }

        delete dataToUpdate.newStockPrice;

        updateDocumentNonBlocking(itemRef, dataToUpdate);
        
        toast({
            title: t('adminDashboard.success'),
            description: "Item update initiated."
        });
        if(onFormSubmit) onFormSubmit();

    } else { // Add new item
        const inventoryCollection = collection(firestore, 'inventoryItems');
        const dataToSave = {
            ...dataToSend,
            entryDate: new Date().toISOString(),
        };
        delete dataToSave.newStockPrice;

        const docRefPromise = addDocumentNonBlocking(inventoryCollection, dataToSave);
        
        docRefPromise.then(docRef => {
            if(docRef) {
                const newItemWithId: InventoryItem = {
                    ...dataToSave,
                    id: docRef.id,
                } as InventoryItem;
                setJustAddedItem(newItemWithId);
            }
        });

        toast({
            title: t('adminDashboard.success'),
            description: "Item creation initiated.",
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
                {t('itemForm.addSuccessDesc', { itemName: justAddedItem.itemName })}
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
                      itemName: '',
                      brand: '',
                      category: '',
                      ref: '',
                      barcode: `BC${Date.now().toString().slice(-6)}`,
                      qty: 0,
                      pmp: 0,
                      newStockPrice: 0,
                      supplier: '',
                      minStock: 10,
                      unit: 'Pièce',
                      notes: '',
                      imagePath: '',
                      imageHint: '',
                    });
                    setImagePreview(null);
                }}>
                    {t('itemForm.addAnother')}
                </Button>
            </div>
        </div>
        <DialogFooter className="p-4 pt-0 border-t bg-muted">
          <DialogClose asChild>
            <Button variant="ghost">{t('itemForm.close')}</Button>
          </DialogClose>
        </DialogFooter>
      </>
    )
  }
  
  return (
    <Form {...form}>
      <PhoneCaptureDialog
        sessionId={captureSessionId}
        onOpenChange={(open) => {
            if (!open) {
                if (captureSessionId && firestore) {
                    const sessionRef = doc(firestore, 'image-capture-sessions', captureSessionId);
                    deleteDocumentNonBlocking(sessionRef);
                }
                setCaptureSessionId(null);
            }
        }}
        onSessionComplete={handlePhoneCaptureComplete}
      />
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <ScrollArea className="h-[60vh] p-1">
          <div className="space-y-4 p-4">
            <FormItem>
                <FormLabel>{t('itemForm.imageLabel')}</FormLabel>
                <div className="flex items-center gap-4">
                    <div className="relative h-24 w-24 flex-shrink-0 border rounded-md overflow-hidden bg-muted">
                        <Image
                            src={imagePreview || 'https://placehold.co/200x200/e2e8f0/64748b'}
                            alt={form.getValues('itemName') || "Item image"}
                            fill
                            className="object-cover"
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                        <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isGeneratingImage}>
                            <Camera className="mr-2 h-4 w-4" />
                            {t('itemForm.uploadImage')}
                        </Button>
                        {!isMobile && (
                            <Button type="button" variant="outline" onClick={handleInitiatePhoneCapture}>
                                <Smartphone className="mr-2 h-4 w-4" />
                                {t('phoneCapture.usePhoneButton')}
                            </Button>
                        )}
                         <Button type="button" variant="outline" onClick={handleGenerateImage} disabled={isGeneratingImage || !form.getValues('itemName') || !form.getValues('category')}>
                            <Sparkles className={`mr-2 h-4 w-4 ${isGeneratingImage ? 'animate-spin' : ''}`} />
                            {isGeneratingImage ? t('itemForm.generating') : t('itemForm.generateImageWithAI')}
                        </Button>
                    </div>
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
              name="itemName"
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
                                            {res.itemName} {res.brand && `- ${res.brand}`}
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
              name="brand"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Marque <span className="text-muted-foreground">(facultatif)</span></FormLabel>
                   <FormControl>
                      <Input
                          {...field}
                          placeholder="ex. Triangle, Goodyear"
                          autoComplete="off"
                        />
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
                    <div className="flex items-center gap-2">
                        <Select onValueChange={field.onChange} value={field.value} disabled={isStockAdditionMode}>
                            <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder={t('itemForm.selectCategory')} />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                {localCategories.map((category) => (
                                    <SelectItem key={category} value={category}>
                                        {category}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <AddCategoryDialog
                            disabled={isStockAdditionMode}
                            onCategoryAdded={(newCategory) => {
                                const trimmedCategory = newCategory.trim();
                                if (!localCategories.some(c => c.toLowerCase() === trimmedCategory.toLowerCase())) {
                                    setLocalCategories(prev => [...prev, trimmedCategory].sort());
                                }
                                form.setValue('category', trimmedCategory, { shouldValidate: true });
                            }}
                        />
                        <CategoryManagementDialog
                            categories={localCategories}
                            warehouseName={warehouseName}
                            allItems={allItems}
                            onUpdate={() => onFormSubmit && onFormSubmit()}
                        >
                            <Button type="button" variant="outline" size="icon" className="shrink-0" disabled={isStockAdditionMode}>
                                <Cog className="h-4 w-4"/>
                            </Button>
                        </CategoryManagementDialog>
                    </div>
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
                        <UnitManagementDialog units={units} allItems={allItems}>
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
                        name="newStockPrice"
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
                    name="minStock"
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
                        <Button type="button" size="sm" variant="outline" onClick={handleGenerateDescription} disabled={isAiLoading || true}>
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
              name="imagePath"
              render={({ field }) => (
                <FormItem className="hidden">
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="imageHint"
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
        <DialogFooter className="p-4 border-t">
            <DialogClose asChild>
              <Button type="button" variant="ghost">{t('warehouse.cancel')}</Button>
            </DialogClose>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isStockAdditionMode ? t('itemForm.saveChanges') : t('itemForm.addItem')}
            </Button>
        </DialogFooter>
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
    onFormSubmit?: () => void;
}

export function ItemFormDialog({ children, item, warehouseName, warehouseId, userRole, units, allItems, onFormSubmit: onFormSubmitProp }: ItemFormDialogProps) {
    const [open, setOpen] = useState(false);
    const { t } = useLanguage();
    
    const handleFormSubmit = () => {
        if (onFormSubmitProp) {
            onFormSubmitProp();
        }
        setOpen(false);
    };

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent 
                className="sm:max-w-[625px] p-0"
                onInteractOutside={(e) => {
                    e.preventDefault();
                }}
            >
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle>{item?.id ? t('itemForm.editTitle') : t('itemForm.addTitle')}</DialogTitle>
                    <DialogDescription>
                        {item?.id ? t('itemForm.editDescription') : t('itemForm.addDescription')}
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
    

    
