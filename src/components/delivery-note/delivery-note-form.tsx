'use client';

import React, { useState, useEffect } from 'react';
import type { Beneficiary, DeliveryNoteItem, InventoryItem } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CalendarIcon, Printer, Trash2, X } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ItemSearch } from './item-search';
import { DeliveryNotePreview } from './delivery-note-preview';

interface DeliveryNoteFormProps {
  inventoryItems: InventoryItem[];
  beneficiaries: Beneficiary[];
  warehouseName: string;
}

export function DeliveryNoteForm({ inventoryItems, beneficiaries, warehouseName }: DeliveryNoteFormProps) {
  const { t, language } = useLanguage();
  const [noteNumber, setNoteNumber] = useState('');
  const [date, setDate] = useState<Date>(new Date());
  const [beneficiary, setBeneficiary] = useState<string>('');
  const [items, setItems] = useState<DeliveryNoteItem[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  useEffect(() => {
    // Generate a unique note number, e.g., 01/24, 02/24
    const year = new Date().getFullYear().toString().slice(-2);
    // This is a mock sequence number. In a real app, you'd fetch the last number from a DB.
    const sequence = Math.floor(Math.random() * 100) + 1; 
    setNoteNumber(`${sequence.toString().padStart(2, '0')}/${year}`);
  }, []);

  const handleAddItem = (item: DeliveryNoteItem) => {
    setItems((prevItems) => [...prevItems, item]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prevItems) => prevItems.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('deliveryNote.title')}</CardTitle>
          <CardDescription>{t('deliveryNote.description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('deliveryNote.noteNumber')}</label>
              <Input value={noteNumber} readOnly disabled />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('deliveryNote.date')}</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(date, 'PPP', { locale: language === 'fr' ? fr : undefined })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('deliveryNote.beneficiary')}</label>
              <Select onValueChange={setBeneficiary} value={beneficiary}>
                <SelectTrigger>
                  <SelectValue placeholder={t('deliveryNote.selectBeneficiary')} />
                </SelectTrigger>
                <SelectContent>
                  {beneficiaries.map((b) => (
                    <SelectItem key={b.id} value={b.name}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <ItemSearch inventoryItems={inventoryItems} onAddItem={handleAddItem} />

      <Card>
        <CardHeader>
          <CardTitle>{t('deliveryNote.addedItems')}</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-muted-foreground text-center">{t('deliveryNote.emptyNote')}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('deliveryNote.designation')}</TableHead>
                  <TableHead className="w-[120px] text-center">{t('warehouse.quantity')}</TableHead>
                  <TableHead className="w-[200px]">{t('deliveryNote.vehicleReg')}</TableHead>
                  <TableHead className="w-[50px] text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>{item.inventoryItem.item_name}</TableCell>
                    <TableCell className="text-center">{item.quantity}</TableCell>
                    <TableCell>{item.vehicleRegistration}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(index)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
            <DialogTrigger asChild>
                <Button disabled={items.length === 0 || !beneficiary}>
                  <Printer className="mr-2 h-4 w-4" />
                  {t('deliveryNote.previewAndPrint')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle>{t('deliveryNote.previewTitle')}</DialogTitle>
                </DialogHeader>
                <DeliveryNotePreview 
                    note={{ id: noteNumber, date, beneficiary, items }}
                />
            </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
