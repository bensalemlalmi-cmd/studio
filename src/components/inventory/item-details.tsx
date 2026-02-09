'use client';

import type { InventoryItem, Unit } from '@/lib/types';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useLanguage } from '@/context/language-provider';
import React, { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Printer, Plus } from 'lucide-react';
import { PrintableBarcodeDialog } from './printable-barcode';
import { Separator } from '../ui/separator';
import { ItemFormDialog } from './item-form';
import { getBaseName } from '@/lib/utils';

const getVariantName = (itemName: string) => itemName.includes(' - ') ? itemName.split(' - ').slice(1).join(' - ').trim() : null;

interface ItemDetailsProps {
  item: InventoryItem;
  allItems: InventoryItem[];
  onClose?: () => void;
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
}

export function ItemDetails({ item, allItems, onClose, warehouseId, userRole, units }: ItemDetailsProps) {
  const { t } = useLanguage();
  const isLowStock = item.qty <= item.minStock;

  const baseName = useMemo(() => getBaseName(item.itemName), [item.itemName]);
  const variantName = useMemo(() => getVariantName(item.itemName), [item.itemName]);

  const otherVariants = useMemo(() => {
      if (!baseName) return [];
      return allItems.filter(i => 
          i.id !== item.id && getBaseName(i.itemName) === baseName
      );
  }, [allItems, item.id, baseName]);

  const details = [
    { label: t('itemForm.categoryLabel'), value: item.category },
    { label: t('warehouse.quantity'), value: `${item.qty} ${t(`units.${item.unit.toLowerCase()}`, item.unit)}` },
    { label: t('warehouse.price'), value: `${item.pmp.toFixed(2)} DA` },
    { label: t('itemForm.barcodeLabel'), value: item.barcode },
    { label: t('itemForm.referenceLabel'), value: item.ref },
    { label: t('itemForm.supplierLabel'), value: item.supplier },
    { label: t('warehouse.minStock'), value: item.minStock },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4">
      <div className="md:col-span-1">
        <Dialog>
            <DialogTrigger asChild>
                <div className="relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg border">
                <Image
                    src={item.imagePath || 'https://placehold.co/400x400/e2e8f0/64748b'}
                    alt={item.itemName || 'Item image'}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 hover:scale-110"
                    data-ai-hint={item.imageHint || "product image"}
                />
                </div>
            </DialogTrigger>
            <DialogContent className="p-0 border-0 max-w-4xl bg-transparent">
                <DialogHeader className="sr-only">
                    <DialogTitle>{`Image of ${item.itemName}`}</DialogTitle>
                </DialogHeader>
                <div className="relative aspect-video w-full">
                    <Image
                        src={item.imagePath || 'https://placehold.co/800x600/e2e8f0/64748b'}
                        alt={item.itemName || 'Item image'}
                        fill
                        className="object-contain"
                        data-ai-hint={item.imageHint || "product image"}
                    />
                </div>
            </DialogContent>
        </Dialog>
      </div>

      <div className="md:col-span-2">
        <div className="flex justify-between items-start">
            <div>
                <h2 className="text-2xl font-bold">{baseName}</h2>
                {variantName && <p className="text-lg text-primary">{variantName}</p>}
            </div>
            {isLowStock && (
                <Badge variant="destructive">{t('warehouse.lowStock')}</Badge>
            )}
        </div>
        <p className="text-muted-foreground mt-1">{item.notes || t('itemDetails.noDescription')}</p>
        
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            {details.map(detail => detail.value ? (
                <div key={detail.label}>
                    <p className="text-muted-foreground">{detail.label}</p>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{String(detail.value)}</p>
                      {detail.label === t('itemForm.barcodeLabel') && (
                          <PrintableBarcodeDialog item={item}>
                              <Button variant="ghost" size="icon" className="h-6 w-6">
                                  <Printer className="h-4 w-4" />
                                  <span className="sr-only">{t('barcodePrinter.printButton')}</span>
                              </Button>
                          </PrintableBarcodeDialog>
                      )}
                    </div>
                </div>
            ) : null)}
        </div>

        {otherVariants.length > 0 && (
            <>
                <Separator className="my-4" />
                <div>
                    <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Autres variantes disponibles</h3>
                    <div className="space-y-3">
                        {otherVariants.map(variant => (
                            <div key={variant.id} className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50">
                                <div className="relative h-12 w-12 flex-shrink-0">
                                    <Image
                                        src={variant.imagePath || 'https://placehold.co/200x200/e2e8f0/64748b'}
                                        alt={variant.itemName}
                                        fill
                                        className="rounded-md object-cover"
                                    />
                                </div>
                                <div className="flex-grow">
                                    <p className="font-semibold">{getVariantName(variant.itemName)}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold">{variant.qty}</p>
                                    <p className="text-xs text-muted-foreground">{t(`units.${variant.unit.toLowerCase()}`, variant.unit)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </>
        )}
        <div className="mt-6">
            <ItemFormDialog
                item={{
                    id: '', // New item
                    itemName: `${baseName} - `,
                    category: item.category,
                    unit: item.unit,
                    ref: '',
                    barcode: '',
                    qty: 0,
                    pmp: 0,
                    warehouse: item.warehouse,
                    minStock: item.minStock,
                    entryDate: '',
                    supplier: item.supplier
                }}
                warehouseName={item.warehouse}
                warehouseId={warehouseId}
                userRole={userRole}
                units={units}
                allItems={allItems}
            >
                <Button variant="outline" className="w-full">
                    <Plus className="mr-2 h-4 w-4" />
                    Ajouter une variante
                </Button>
            </ItemFormDialog>
        </div>
      </div>
    </div>
  );
}
