'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Image from 'next/image';
import type { InventoryItem, DeliveryNoteItem, Vehicle } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Search, ZoomIn, CheckCircle, ChevronsUpDown, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { checkLastConsumptionAction } from '@/app/actions';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';

interface ItemSearchProps {
  inventoryItems: InventoryItem[];
  vehicles: Vehicle[];
  onAddItem: (item: DeliveryNoteItem) => void;
}

export function ItemSearch({ inventoryItems, vehicles, onAddItem }: ItemSearchProps) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [vehicleRegistration, setVehicleRegistration] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isVehiclePopoverOpen, setIsVehiclePopoverOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);


  const filteredItems = useMemo(() => {
    if (!searchTerm) {
      return [];
    }
    const lowercasedTerm = searchTerm.toLowerCase();
    return inventoryItems.filter(
      (item) =>
        item.itemName.toLowerCase().includes(lowercasedTerm) ||
        item.category.toLowerCase().includes(lowercasedTerm) ||
        item.barcode.toLowerCase().includes(lowercasedTerm)
    ).slice(0, 5); // Limit to 5 results for performance
  }, [searchTerm, inventoryItems]);

  const handleSelect = (item: InventoryItem) => {
    setSelectedItem(item);
    setSearchTerm('');
    // Reset state for the new dialog instance
    setQuantity(1);
    setVehicleRegistration('');
    setIsDialogOpen(true);
  };
  
  const handleAddItem = () => {
    if (!selectedItem) return;
    if (quantity <= 0) {
        toast({ variant: 'destructive', title: t('error'), description: "La quantité doit être supérieure à zéro." });
        return;
    }
    if (quantity > selectedItem.qty) {
        toast({ variant: 'destructive', title: t('error'), description: `Stock insuffisant. Disponible : ${selectedItem.qty}`});
        return;
    }
    if (!vehicleRegistration) {
        toast({ variant: 'destructive', title: t('error'), description: "Le numéro d'immatriculation est requis."});
        return;
    }

    onAddItem({
      inventoryItem: selectedItem,
      quantity,
      vehicleRegistration
    });
    
    toast({
        title: "Article ajouté",
        description: `${quantity} x ${selectedItem.itemName} ajouté au bon de sortie.`,
    });

    setIsDialogOpen(false);
    setSelectedItem(null);
    setQuantity(1);
    setVehicleRegistration('');
  }

   useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
            setSearchTerm('');
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{t('deliveryNote.itemSearch')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative" ref={searchContainerRef}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder={t('deliveryNote.itemSearchPlaceholder')}
              className="w-full pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {filteredItems.length > 0 && (
              <div className="absolute top-full mt-1 w-full rounded-md border bg-background shadow-lg z-10">
                <ul className="py-1">
                  {filteredItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-accent"
                      onClick={() => handleSelect(item)}
                    >
                      <div className="relative h-10 w-10 flex-shrink-0">
                         <Image src={item.imagePath || 'https://placehold.co/100x100'} alt={item.itemName || 'Item image'} fill className="rounded object-cover" />
                      </div>
                      <div>
                        <p className="font-semibold">{item.itemName}</p>
                        <p className="text-xs text-muted-foreground">{item.category} - Stock: {item.qty}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent
          className="sm:max-w-md"
          onInteractOutside={(e) => {
            // This prevents the dialog from closing when interacting with the popover,
            // allowing search and selection within the combobox.
            e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>{selectedItem?.itemName}</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              <div className="relative aspect-video w-full rounded-lg overflow-hidden border">
                <Image src={selectedItem.imagePath || 'https://placehold.co/400x300'} alt={selectedItem.itemName || 'Item image'} layout="fill" objectFit="cover" />
                 <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="absolute top-2 right-2 bg-black/50 hover:bg-black/75 text-white">
                            <ZoomIn className="h-5 w-5" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="p-0 border-0 max-w-4xl bg-transparent">
                        <DialogHeader className="sr-only">
                            <DialogTitle>{`Image of ${selectedItem.itemName}`}</DialogTitle>
                        </DialogHeader>
                        <div className="relative aspect-video">
                            <Image src={selectedItem.imagePath || 'https://placehold.co/800x600'} alt={selectedItem.itemName || 'Item image'} layout="fill" objectFit="contain" />
                        </div>
                    </DialogContent>
                </Dialog>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantity">{t('deliveryNote.quantity')}</Label>
                  <Input 
                    id="quantity" 
                    type="number" 
                    value={quantity} 
                    onChange={e => setQuantity(Number(e.target.value))}
                    min="1"
                    max={selectedItem.qty}
                  />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="vehicle-reg">{t('deliveryNote.vehicleRegistration')}</Label>
                  <Popover open={isVehiclePopoverOpen} onOpenChange={setIsVehiclePopoverOpen}>
                        <PopoverTrigger asChild>
                            <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={isVehiclePopoverOpen}
                            className="w-full justify-between"
                            >
                            {vehicleRegistration || t('deliveryNote.selectVehicle')}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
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
                                            onSelect={(currentValue: string) => {
                                                setVehicleRegistration(currentValue);
                                                setIsVehiclePopoverOpen(false);

                                                if (!selectedItem || !currentValue) return;

                                                checkLastConsumptionAction(selectedItem.id, currentValue).then(result => {
                                                    if (result.success && result.lastDate) {
                                                        const formattedDate = format(new Date(result.lastDate), 'PPP', { locale: language === 'fr' ? fr : undefined });
                                                        toast({
                                                            variant: "default",
                                                            title: t('deliveryNote.consumptionAlertTitle'),
                                                            description: `${t('deliveryNote.consumptionAlertDesc')} ${formattedDate}.`,
                                                            duration: 8000,
                                                        });
                                                    }
                                                });
                                            }}
                                        >
                                            <Check
                                                className={cn(
                                                "mr-2 h-4 w-4",
                                                vehicleRegistration === v.registrationNumber ? "opacity-100" : "opacity-0"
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
                </div>
              </div>
              <Button className="w-full" onClick={handleAddItem}>
                <CheckCircle className="mr-2 h-4 w-4" />
                {t('deliveryNote.addItemToNote')}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
