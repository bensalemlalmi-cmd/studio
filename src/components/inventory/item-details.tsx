'use client';

import type { InventoryItem } from '@/lib/types';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useLanguage } from '@/context/language-provider';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { PrintableBarcodeDialog } from './printable-barcode';

interface ItemDetailsProps {
  item: InventoryItem;
}

export function ItemDetails({ item }: ItemDetailsProps) {
  const { t } = useLanguage();
  const isLowStock = item.qty <= item.min_stock;
  const [isPrintDialogOpen, setIsPrintDialogOpen] = useState(false);

  const details = [
    { label: t('itemForm.categoryLabel'), value: item.category },
    { label: t('warehouse.quantity'), value: `${item.qty} ${t(`units.${item.unit.toLowerCase()}`)}` },
    { label: t('warehouse.price'), value: `${item.pmp.toFixed(2)} DA` },
    { label: t('itemForm.barcodeLabel'), value: item.barcode },
    { label: t('itemForm.referenceLabel'), value: item.ref },
    { label: t('itemForm.supplierLabel'), value: item.supplier },
    { label: t('warehouse.minStock'), value: item.min_stock },
  ];

  return (
    <>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4">
      <div className="md:col-span-1">
        <Dialog>
            <DialogTrigger asChild>
                <div className="relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg border">
                <Image
                    src={item.image_path || 'https://placehold.co/400x400/e2e8f0/64748b'}
                    alt={item.item_name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 hover:scale-110"
                    data-ai-hint={item.image_hint || "product image"}
                />
                </div>
            </DialogTrigger>
            <DialogContent className="p-0 border-0 max-w-4xl bg-transparent">
                <DialogHeader className="sr-only">
                    <DialogTitle>{`Image of ${item.item_name}`}</DialogTitle>
                </DialogHeader>
                <div className="relative aspect-video w-full">
                    <Image
                        src={item.image_path || 'https://placehold.co/800x600/e2e8f0/64748b'}
                        alt={item.item_name}
                        fill
                        className="object-contain"
                        data-ai-hint={item.image_hint || "product image"}
                    />
                </div>
            </DialogContent>
        </Dialog>
      </div>

      <div className="md:col-span-2">
        <div className="flex justify-between items-start">
            <h2 className="text-2xl font-bold">{item.item_name}</h2>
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
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsPrintDialogOpen(true)}>
                              <Printer className="h-4 w-4" />
                              <span className="sr-only">{t('barcodePrinter.printButton')}</span>
                          </Button>
                      )}
                    </div>
                </div>
            ) : null)}
        </div>
      </div>
    </div>
    <PrintableBarcodeDialog item={item} open={isPrintDialogOpen} onOpenChange={setIsPrintDialogOpen} />
    </>
  );
}
