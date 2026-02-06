'use client';

import React, { useMemo } from 'react';
import type { SupplierInvoiceItem, InventoryItem, DeliveryNote } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';

interface ItemConsumptionHistoryDialogProps {
  item: SupplierInvoiceItem;
  inventoryItem?: InventoryItem;
  deliveryNotes: DeliveryNote[];
  children: React.ReactNode;
}

export function ItemConsumptionHistoryDialog({ item, inventoryItem, deliveryNotes, children }: ItemConsumptionHistoryDialogProps) {
  const { t } = useLanguage();

  const consumptionEvents = useMemo(() => {
    if (!inventoryItem) {
      return [];
    }
    const events: { date: Date, noteId: string, quantity: number, beneficiary: string }[] = [];
    deliveryNotes.forEach(note => {
      if (Array.isArray(note.items)) {
        note.items.forEach(noteItem => {
          if (noteItem.inventoryItem?.id === inventoryItem.id) {
            events.push({
              date: (note.date as any)?.toDate ? (note.date as any).toDate() : new Date(note.date),
              noteId: note.id,
              quantity: noteItem.quantity,
              beneficiary: note.beneficiary,
            });
          }
        });
      }
    });
    return events.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [inventoryItem, deliveryNotes]);

  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('history.consumptionHistoryFor')} "{item.itemName}"</DialogTitle>
          <DialogDescription>
            {t('history.consumptionHistoryDesc')}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-96">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('deliveryNote.noteNumber')}</TableHead>
                <TableHead>{t('deliveryNote.date')}</TableHead>
                <TableHead>{t('deliveryNote.beneficiary')}</TableHead>
                <TableHead className="text-right">{t('deliveryNote.quantity')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {consumptionEvents.length > 0 ? (
                consumptionEvents.map((event, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-mono">{event.noteId}</TableCell>
                    <TableCell>{format(event.date, 'dd/MM/yyyy')}</TableCell>
                    <TableCell>{event.beneficiary}</TableCell>
                    <TableCell className="text-right">{event.quantity} {item.unit}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    {t('history.noConsumptionData')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
