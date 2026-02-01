'use client';

import React, { useState, useEffect, useActionState, useRef } from 'react';
import type { Beneficiary, DeliveryNote, DeliveryNoteItem, InventoryItem, Vehicle } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { CalendarIcon, Printer, Trash2, X, Cog, PlusCircle, Save } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ItemSearch } from './item-search';
import { DeliveryNotePreview } from './delivery-note-preview';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { addBeneficiaryAction, deleteBeneficiaryAction, saveDeliveryNoteAction, editDeliveryNoteAction } from '@/app/actions';
import { Skeleton } from '../ui/skeleton';

function ManageBeneficiariesDialog({ beneficiaries, warehouseId }: { beneficiaries: Beneficiary[], warehouseId: string }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [addState, addAction] = useActionState(addBeneficiaryAction, { success: false, message: '', errors: {} });
  const addFormRef = useRef<HTMLFormElement>(null);
  
  useEffect(() => {
    if (addState?.success) {
        toast({ title: t('adminDashboard.success'), description: addState.message });
        addFormRef.current?.reset();
    } else if (addState?.message && !addState.errors) {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: addState.message });
    }
  }, [addState, toast, t]);

  const handleDelete = async (id: number) => {
    const result = await deleteBeneficiaryAction(id, warehouseId);
    if (result.success) {
        toast({ title: t('adminDashboard.success'), description: result.message });
    } else {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
    }
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{t('deliveryNote.manageBeneficiaries')}</DialogTitle>
        <DialogDescription>{t('deliveryNote.manageBeneficiariesDesc')}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <form action={addAction} ref={addFormRef} className="flex gap-2">
            <Input name="name" placeholder={t('deliveryNote.newBeneficiaryPlaceholder')} required />
            <input type="hidden" name="warehouseId" value={warehouseId} />
            <Button type="submit" size="icon"><PlusCircle className="h-4 w-4" /></Button>
        </form>
        {addState?.errors?.name && <p className="text-sm text-destructive mt-1">{addState.errors.name[0]}</p>}
        
        <ScrollArea className="h-64 border rounded-md p-2">
            {beneficiaries.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">{t('deliveryNote.noBeneficiaries')}</p>
            ) : (
                <div className="space-y-2">
                    {beneficiaries.map((b) => (
                        <div key={b.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                            <span className="text-sm">{b.name}</span>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>{t('deliveryNote.deleteBeneficiaryTitle')}</AlertDialogTitle>
                                        <AlertDialogDescription>{t('deliveryNote.deleteBeneficiaryDesc')} <strong>{b.name}</strong>?</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(b.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    ))}
                </div>
            )}
        </ScrollArea>
      </div>
    </DialogContent>
  );
}

interface DeliveryNoteFormProps {
  inventoryItems: InventoryItem[];
  beneficiaries: Beneficiary[];
  vehicles: Vehicle[];
  warehouseName: string;
  warehouseId: string;
  noteNumber: string;
  existingNote?: DeliveryNote | null;
}

export function DeliveryNoteForm({ inventoryItems, beneficiaries, vehicles, warehouseName, warehouseId, noteNumber, existingNote }: DeliveryNoteFormProps) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [beneficiary, setBeneficiary] = useState<string>('');
  const [items, setItems] = useState<DeliveryNoteItem[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isManageBeneficiariesOpen, setIsManageBeneficiariesOpen] = useState(false);
  const [savedNote, setSavedNote] = useState<DeliveryNote | null>(null);
  const [isClient, setIsClient] = useState(false);
  
  useEffect(() => {
    setIsClient(true);
    if (existingNote) {
        setDate(new Date(existingNote.date));
        setBeneficiary(existingNote.beneficiary);
        setItems(existingNote.items);
    } else {
        setDate(new Date());
    }
  }, [existingNote]);

  const handleAddItem = (item: DeliveryNoteItem) => {
    setItems((prevItems) => [...prevItems, item]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prevItems) => prevItems.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!date || !beneficiary || items.length === 0) return;

    const payload = {
        noteId: noteNumber,
        date,
        beneficiary,
        items,
        warehouseId,
    };
    
    const result = existingNote 
        ? await editDeliveryNoteAction(payload) 
        : await saveDeliveryNoteAction({ ...payload, noteNumber: noteNumber });

    if (result.success) {
        toast({ title: t('adminDashboard.success'), description: result.message || t('deliveryNote.saveSuccess') });
        setSavedNote({ id: noteNumber, date, beneficiary, items, warehouseId });
        setIsPreviewOpen(true);
    } else {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message || t('deliveryNote.saveError') });
    }
  };

  if (!isClient) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-3/4 mt-2" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2"><Skeleton className="h-5 w-24" /><Skeleton className="h-10 w-full" /></div>
              <div className="space-y-2"><Skeleton className="h-5 w-16" /><Skeleton className="h-10 w-full" /></div>
              <div className="space-y-2"><Skeleton className="h-5 w-32" /><Skeleton className="h-10 w-full" /></div>
            </div>
          </CardContent>
        </Card>
        <Card><CardHeader><Skeleton className="h-7 w-48" /></CardHeader><CardContent><Skeleton className="h-12 w-full" /></CardContent></Card>
        <Card><CardHeader><Skeleton className="h-7 w-48" /></CardHeader><CardContent><div className="h-24 border-2 border-dashed rounded-md flex items-center justify-center"><p className="text-muted-foreground">{t('deliveryNote.emptyNote')}</p></div></CardContent></Card>
        <div className="flex justify-end"><Skeleton className="h-10 w-48" /></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{existingNote ? t('search.editDN') : t('deliveryNote.title')}</CardTitle>
          <CardDescription>{existingNote ? t('search.editDNDesc') : t('deliveryNote.description')}</CardDescription>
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
                  <Button variant="outline" className="w-full justify-start text-left font-normal" disabled={!date}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, 'PPP', { locale: language === 'fr' ? fr : undefined }) : "..."}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t('deliveryNote.beneficiary')}</label>
              <div className="flex gap-2">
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
                <Dialog open={isManageBeneficiariesOpen} onOpenChange={setIsManageBeneficiariesOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="icon">
                            <Cog className="h-4 w-4" />
                        </Button>
                    </DialogTrigger>
                    <ManageBeneficiariesDialog 
                        beneficiaries={beneficiaries} 
                        warehouseId={warehouseId} 
                    />
                </Dialog>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <ItemSearch inventoryItems={inventoryItems} vehicles={vehicles} onAddItem={handleAddItem} />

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
                    <TableCell className="font-medium">{item.inventoryItem.item_name} - <span className="text-muted-foreground">{item.inventoryItem.category}</span></TableCell>
                    <TableCell className="text-center">{item.quantity} {t(`units.${item.inventoryItem.unit.toLowerCase()}`)}</TableCell>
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
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button disabled={items.length === 0 || !beneficiary || !date}>
                  <Save className="mr-2 h-4 w-4" />
                  {existingNote ? t('itemForm.saveChanges') : t('deliveryNote.saveAndPreview')}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{existingNote ? t('search.confirmEditTitle') : t('deliveryNote.confirmSaveTitle')}</AlertDialogTitle>
                    <AlertDialogDescription>{existingNote ? t('search.confirmEditDesc') : t('deliveryNote.confirmSaveDesc')}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleSave}>{t('deliveryNote.confirm')}</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
            <DialogContent className="max-w-4xl p-0">
                <DialogHeader className="p-6 pb-0">
                    <DialogTitle>{t('deliveryNote.previewTitle')}</DialogTitle>
                </DialogHeader>
                {savedNote && <DeliveryNotePreview 
                    note={savedNote}
                />}
            </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
