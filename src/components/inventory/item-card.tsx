'use client';

import type { InventoryItem, Unit } from '@/lib/types';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Tag, Barcode, Building, AlertTriangle, Expand, Printer, PlusCircle } from 'lucide-react';
import { ItemFormDialog } from '@/components/inventory/item-form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import { ItemDetails } from './item-details';
import { cn } from '@/lib/utils';
import React, { useState, useEffect, useRef } from 'react';
import { PrintableBarcodeDialog } from './printable-barcode';
import { useFirestore, deleteDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { AddStockDialog } from './add-stock-dialog';
import { Checkbox } from '@/components/ui/checkbox';


interface ItemCardProps {
  item: InventoryItem;
  warehouseName: string;
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
  allItems: InventoryItem[];
  isSelected: boolean;
  onSelectItem: (itemId: string) => void;
}

export function ItemCard({ item, warehouseName, warehouseId, userRole, units, allItems, isSelected, onSelectItem }: ItemCardProps) {
  const { t } = useLanguage();
  const isLowStock = item.qty <= item.minStock;
  const { toast } = useToast();
  const [isClient, setIsClient] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const firestore = useFirestore();

  // State for image zoom/pan
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const imageContainerRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleDelete = () => {
    if (!firestore) return;
    const itemRef = doc(firestore, 'inventoryItems', item.id);
    deleteDocumentNonBlocking(itemRef);
    toast({
      title: "Deletion Initiated",
      description: `Deletion for item "${item.itemName}" has been initiated.`,
    });
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
        setIsImageZoomed(false);
        setPan({ x: 0, y: 0 });
    }
    setDialogOpen(open);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isImageZoomed) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      const newX = e.clientX - panStart.x;
      const newY = e.clientY - panStart.y;
      setPan({ x: newX, y: newY });
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const toggleZoom = () => {
      setIsImageZoomed(prev => {
          if (prev) { // if zooming out, reset pan
              setPan({x: 0, y: 0});
          }
          return !prev;
      });
  };


  return (
    <>
      <Card 
        onClick={() => onSelectItem(item.id)}
        className={cn(
        "overflow-hidden transition-all hover:shadow-md cursor-pointer",
        isSelected && "ring-2 ring-primary border-primary",
        isLowStock && !isSelected ? "border-destructive/40 bg-destructive/5 hover:border-destructive/60" : "hover:border-primary/50"
      )}>
        <CardContent className="flex items-start gap-4 p-4">
          <div className="flex flex-grow flex-col sm:flex-row gap-4">
            
            <div className="relative h-28 w-full sm:w-28 flex-shrink-0 cursor-pointer" onClick={(e) => { e.stopPropagation(); setDialogOpen(true); }}>
                <Image
                  src={item.imagePath || 'https://placehold.co/200x200/e2e8f0/64748b'}
                  alt={item.itemName || 'Item image'}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="rounded-md object-cover"
                  data-ai-hint={item.imageHint || "product image"}
                />
            </div>
            
            <div className="flex-grow flex flex-col">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold">{item.brand || 'Variante de base'}</h3>
                  <p className="text-sm text-muted-foreground">{item.category}</p>
                </div>
                {isLowStock && (
                    <Badge variant="destructive" className="flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        {t('warehouse.lowStock')}
                    </Badge>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {item.ref && <div className="flex items-center gap-1"><Tag className="h-3 w-3" /><span>Ref: {item.ref}</span></div>}
                <div className="flex items-center gap-1"><Barcode className="h-3 w-3" /><span>{item.barcode}</span></div>
                {item.supplier && <div className="flex items-center gap-1"><Building className="h-3 w-3" /><span>{item.supplier}</span></div>}
              </div>

              <div className="mt-auto pt-3 flex flex-wrap items-end justify-between gap-y-2">
                <div className="flex items-baseline gap-4">
                    <div>
                        <p className="text-xs text-muted-foreground">{t('warehouse.quantity')}</p>
                        <p className={`text-xl font-bold ${isLowStock ? 'text-destructive' : 'text-primary'}`}>{item.qty}</p>
                        <p className="text-xs text-muted-foreground -mt-1">{t(`units.${item.unit.toLowerCase()}`, item.unit)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">{t('warehouse.minStock')}</p>
                        <p className="text-xl font-bold">{item.minStock}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">{t('warehouse.price')}</p>
                        <p className="text-xl font-bold">{item.pmp.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground -mt-1">DA</p>
                    </div>
                </div>
                
                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                  <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="icon">
                            <Expand className="h-4 w-4" />
                            <span className="sr-only">{t('warehouse.viewDetails')}</span>
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-3xl">
                        <DialogHeader className="sr-only">
                            <DialogTitle>{item.itemName}</DialogTitle>
                        </DialogHeader>
                        <ItemDetails
                            item={item}
                            allItems={allItems}
                            onClose={() => setDetailsOpen(false)}
                            warehouseId={warehouseId}
                            userRole={userRole}
                            units={units}
                        />
                    </DialogContent>
                  </Dialog>
                  
                  <AddStockDialog item={item}>
                    <Button variant="outline" size="icon">
                      <PlusCircle className="h-4 w-4" />
                      <span className="sr-only">Ajouter du Stock</span>
                    </Button>
                  </AddStockDialog>

                  <PrintableBarcodeDialog item={item}>
                    <Button variant="outline" size="icon">
                      <Printer className="h-4 w-4" />
                      <span className="sr-only">{t('barcodePrinter.printButton')}</span>
                    </Button>
                  </PrintableBarcodeDialog>

                  <ItemFormDialog item={item} warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={units} allItems={allItems}>
                    <Button variant="outline" size="icon">
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">{t('warehouse.editItem')}</span>
                    </Button>
                  </ItemFormDialog>
                  
                  {isClient && userRole === 'Admin' && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="icon">
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">{t('warehouse.deleteItem')}</span>
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t('warehouse.deleteConfirmationTitle')}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t('warehouse.deleteConfirmationDesc')}
                            <strong className="mx-1">{item.itemName}</strong>
                            {t('warehouse.fromInventory')}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => onSelectItem(item.id)}
              aria-label={`Select ${item.itemName}`}
              className="mt-1.5 h-5 w-5"
            />
          </div>
        </CardContent>
      </Card>
      <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent 
            className="p-0 border-0 bg-transparent shadow-none w-screen h-screen max-w-none rounded-none top-0 left-0 translate-x-0 translate-y-0 flex items-center justify-center"
            onInteractOutside={(e) => {
                // Prevent closing on panning outside
                if (isPanning) {
                    e.preventDefault();
                }
            }}
        >
            <DialogHeader className="sr-only">
                <DialogTitle>{`Image of ${item.itemName}`}</DialogTitle>
            </DialogHeader>
            <div 
                ref={imageContainerRef}
                className="relative w-full h-full overflow-hidden"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onDoubleClick={toggleZoom}
            >
                <div
                    style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${isImageZoomed ? 2 : 1})`,
                        cursor: isImageZoomed ? (isPanning ? 'grabbing' : 'grab') : 'zoom-in',
                    }}
                    className="w-full h-full transition-transform duration-200"
                >
                    <Image
                        src={item.imagePath || 'https://placehold.co/800x600/e2e8f0/64748b'}
                        alt={item.itemName || 'Item image'}
                        fill
                        className="object-contain"
                        data-ai-hint={item.imageHint || "product image"}
                        onClick={!isImageZoomed ? toggleZoom : undefined}
                        draggable={false}
                    />
                </div>
            </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
