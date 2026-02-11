'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { Beneficiary, DeliveryNote, DeliveryNoteItem, Vehicle } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { CalendarIcon, Printer, Trash2, X, Cog, PlusCircle, Save } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ItemSearch } from './item-search';
import { DeliveryNotePreview } from './delivery-note-preview';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Skeleton } from '../ui/skeleton';
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc, writeBatch, serverTimestamp, increment, getDocs, limit, orderBy } from 'firebase/firestore';
import { notFound } from 'next/navigation';

function ManageBeneficiariesDialog({ beneficiaries, warehouseId }: { beneficiaries: Beneficiary[], warehouseId: string }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const firestore = useFirestore();
  const [newBeneficiaryName, setNewBeneficiaryName] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) {
      toast({ variant: 'destructive', title: t('adminDashboard.error'), description: 'Firestore not available' });
      return;
    }
    const trimmedName = newBeneficiaryName.trim();
    if (!trimmedName) {
      toast({ variant: 'destructive', title: t('adminDashboard.error'), description: "Beneficiary name cannot be empty." });
      return;
    }

    addDocumentNonBlocking(collection(firestore, 'beneficiaries'), { name: trimmedName });
    toast({ title: t('adminDashboard.success'), description: "Beneficiary creation initiated." });
    setNewBeneficiaryName('');
  };

  const handleDelete = (id: string) => {
    if (!firestore) {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: 'Firestore not available' });
        return;
    }
    const beneficiaryRef = doc(firestore, 'beneficiaries', id);
    deleteDocumentNonBlocking(beneficiaryRef);
    toast({ title: t('adminDashboard.success'), description: "Beneficiary deletion initiated." });
  };

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{t('deliveryNote.manageBeneficiaries')}</DialogTitle>
        <DialogDescription>{t('deliveryNote.manageBeneficiariesDesc')}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <form onSubmit={handleAdd} className="flex gap-2">
            <Input 
              name="name" 
              placeholder={t('deliveryNote.newBeneficiaryPlaceholder')} 
              required 
              value={newBeneficiaryName}
              onChange={(e) => setNewBeneficiaryName(e.target.value)}
            />
            <Button type="submit" size="icon"><PlusCircle className="h-4 w-4" /></Button>
        </form>
        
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

function DeliveryNoteFormSkeleton() {
  const { t } = useLanguage();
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

interface DeliveryNoteFormProps {
  warehouseName: string;
  warehouseId: string;
  noteId?: string;
}

export function DeliveryNoteForm({ warehouseName, warehouseId, noteId }: DeliveryNoteFormProps) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  
  // Data fetching
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
  }, [firestore, user, warehouseName]);

  const beneficiariesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'beneficiaries');
  }, [firestore, user]);

  const vehiclesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'vehicles');
  }, [firestore, user]);
  
  const noteRef = useMemoFirebase(() => {
    if (!firestore || !user || !noteId) return null;
    return doc(firestore, 'deliveryNotes', noteId);
  }, [firestore, user, noteId]);
  
  const { data: inventoryItemsData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);
  const { data: beneficiariesData, isLoading: beneficiariesLoading, error: beneficiariesError } = useCollection<Beneficiary>(beneficiariesQuery);
  const { data: vehiclesData, isLoading: vehiclesLoading, error: vehiclesError } = useCollection<Vehicle>(vehiclesQuery);
  const { data: existingNote, isLoading: noteLoading, error: noteError } = useDoc<DeliveryNote>(noteRef);
  
  const inventoryItems = inventoryItemsData || [];
  const beneficiaries = beneficiariesData || [];
  const vehicles = vehiclesData || [];
  const isLoading = isUserLoading || inventoryLoading || beneficiariesLoading || vehiclesLoading || (noteId ? noteLoading : false);
  
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [beneficiary, setBeneficiary] = useState<string>('');
  const [items, setItems] = useState<DeliveryNoteItem[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isManageBeneficiariesOpen, setIsManageBeneficiariesOpen] = useState(false);
  const [savedNote, setSavedNote] = useState<DeliveryNote | null>(null);
  const [noteNumber, setNoteNumber] = useState<string>(t('deliveryNote.autoGenerated'));
  
  useEffect(() => {
      if (!noteId && firestore) {
          setNoteNumber('Chargement...');
          const fetchNextNoteNumber = async () => {
              const currentYear = new Date().getFullYear();
              const notesCollection = collection(firestore, 'deliveryNotes');
              // Query without orderBy to avoid needing a composite index.
              const q = query(notesCollection, where('year', '==', currentYear));
              
              try {
                  const querySnapshot = await getDocs(q);
                  let maxId = 0;
                  // Find the max sequentialId on the client side.
                  if (!querySnapshot.empty) {
                      querySnapshot.forEach(doc => {
                        const note = doc.data() as DeliveryNote;
                        if (note.sequentialId > maxId) {
                            maxId = note.sequentialId;
                        }
                      });
                  }
                  const nextId = maxId + 1;
                  const formattedId = `${String(nextId).padStart(3, '0')}/${String(currentYear).slice(-2)}`;
                  setNoteNumber(formattedId);
              } catch (error) {
                  console.error("Error fetching next note number: ", error);
                  setNoteNumber("Erreur");
              }
          };
          fetchNextNoteNumber();
      } else if (noteId) {
          const formattedId = noteId.replace('-', '/');
          setNoteNumber(formattedId);
      }
  }, [noteId, firestore, t]);

  useEffect(() => {
    if (inventoryError) toast({ variant: 'destructive', title: 'Error', description: inventoryError.message });
    if (beneficiariesError) toast({ variant: 'destructive', title: 'Error', description: beneficiariesError.message });
    if (vehiclesError) toast({ variant: 'destructive', title: 'Error', description: vehiclesError.message });
    if (noteError) toast({ variant: 'destructive', title: 'Error', description: noteError.message });
  }, [inventoryError, beneficiariesError, vehiclesError, noteError, toast]);
  
  useEffect(() => {
    if (isLoading) return; // Wait for data to load

    if (noteId && existingNote === null) {
      // If an ID is provided, but fetching resulted in null (doesn't exist or permissions issue after loading)
      notFound();
    }

    if (existingNote) {
        if (existingNote.warehouseId !== warehouseId || existingNote.status !== 'valid') {
            notFound(); // If the note doesn't belong here or isn't valid, 404
        }
        const safeDate = existingNote.date ? ((existingNote.date as any).toDate ? (existingNote.date as any).toDate() : new Date(existingNote.date)) : undefined;
        setDate(safeDate);
        setBeneficiary(existingNote.beneficiary);
        setItems(existingNote.items);
    } else if (!noteId) { // Only set to new if we are not in an edit-loading state
        setDate(new Date());
    }
  }, [existingNote, isLoading, noteId, warehouseId]);

  const handleAddItem = (item: DeliveryNoteItem) => {
    setItems((prevItems) => [...prevItems, item]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prevItems) => prevItems.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!date || !beneficiary || items.length === 0 || !firestore || !user) {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: 'Veuillez remplir tous les champs requis.'});
        return;
    };

    const isEditing = !!noteId;

    try {
        const batch = writeBatch(firestore);

        if (isEditing) {
            if (!existingNote) throw new Error("La note originale est introuvable pour la modification.");

            const noteDocRef = doc(firestore, 'deliveryNotes', noteId);
             const deliveryNoteForDb = {
                beneficiary,
                date: date,
                items: items, 
                warehouseId,
                status: 'valid' as const
                // sequentialId and year are not updated
            };
            batch.update(noteDocRef, deliveryNoteForDb);

            const oldItemMap = new Map(existingNote.items.map(i => [i.inventoryItem.id, i.quantity]));
            const newItemMap = new Map(items.map(i => [i.inventoryItem.id, i.quantity]));
            
            const allItemIds = new Set([...oldItemMap.keys(), ...newItemMap.keys()]);

            for (const itemId of allItemIds) {
                const oldQty = oldItemMap.get(itemId) || 0;
                const newQty = newItemMap.get(itemId) || 0;
                const qtyDifference = newQty - oldQty;
                
                if (qtyDifference !== 0) {
                    const itemDocRef = doc(firestore, 'inventoryItems', itemId);
                    batch.update(itemDocRef, { qty: increment(-qtyDifference) });

                    const transactionRef = doc(collection(firestore, 'transactions'));
                    const itemInfo = items.find(i => i.inventoryItem.id === itemId) || existingNote.items.find(i => i.inventoryItem.id === itemId);
                    const pmp = itemInfo!.inventoryItem.pmp;
                    batch.set(transactionRef, {
                        itemId: itemId,
                        transactionType: 'Ajustement Sortie',
                        quantity: -qtyDifference,
                        unitPrice: pmp,
                        totalPrice: -qtyDifference * pmp,
                        warehouse: warehouseName,
                        user: user.uid,
                        date: serverTimestamp(),
                        details: `Modification du Bon de Sortie N°: ${noteId}`
                    });
                }
            }
            
            await batch.commit();

            const savedNoteData: DeliveryNote = {
                id: noteId,
                date: deliveryNoteForDb.date,
                beneficiary: deliveryNoteForDb.beneficiary,
                items: deliveryNoteForDb.items,
                warehouseId: deliveryNoteForDb.warehouseId,
                status: deliveryNoteForDb.status,
                sequentialId: existingNote.sequentialId,
                year: existingNote.year,
            };
            toast({ title: t('adminDashboard.success'), description:  "Bon de sortie mis à jour." });
            setSavedNote(savedNoteData);
            setIsPreviewOpen(true);

        } else {
            // Recalculate next ID right before saving to minimize race condition
            const currentYear = new Date().getFullYear();
            const notesCollection = collection(firestore, 'deliveryNotes');
            const q = query(notesCollection, where('year', '==', currentYear), orderBy('sequentialId', 'desc'), limit(1));
            const querySnapshot = await getDocs(q);

            let nextSequentialId = 1;
            if (!querySnapshot.empty) {
                nextSequentialId = (querySnapshot.docs[0].data().sequentialId || 0) + 1;
            }
            // Use dash for Firestore ID, as slashes are not allowed.
            const newNoteId = `${String(nextSequentialId).padStart(3, '0')}-${String(currentYear).slice(-2)}`;
            const deliveryNoteRef = doc(firestore, 'deliveryNotes', newNoteId);

            const deliveryNoteForDb = {
                beneficiary,
                date: date,
                items, 
                warehouseId,
                status: 'valid' as const,
                sequentialId: nextSequentialId,
                year: currentYear,
            };

            batch.set(deliveryNoteRef, deliveryNoteForDb);

            for (const item of items) {
                const itemRef = doc(firestore, 'inventoryItems', item.inventoryItem.id);
                batch.update(itemRef, { qty: increment(-item.quantity) });
                
                const transactionRef = doc(collection(firestore, 'transactions'));
                batch.set(transactionRef, {
                    itemId: item.inventoryItem.id,
                    transactionType: 'Sortie',
                    quantity: item.quantity,
                    unitPrice: item.inventoryItem.pmp,
                    totalPrice: item.quantity * item.inventoryItem.pmp,
                    warehouse: warehouseName,
                    user: user.uid,
                    date: serverTimestamp(),
                    details: `Bon de Sortie N°: ${newNoteId.replace('-', '/')}`
                });
            }

            await batch.commit();

            const savedNoteData: DeliveryNote = {
                id: newNoteId,
                ...deliveryNoteForDb,
            };
            
            toast({ title: t('adminDashboard.success'), description: t('deliveryNote.saveSuccess') });
            setSavedNote(savedNoteData);
            setIsPreviewOpen(true);

            // Reset form for next note
            setItems([]);
            setBeneficiary('');
            setDate(new Date());
        }

    } catch (e: any) {
        console.error("Failed to save delivery note:", e);
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: e.message || t('deliveryNote.saveError') });
    }
  };


  if (isLoading) {
    return <DeliveryNoteFormSkeleton />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{noteId ? t('search.editDN') : t('deliveryNote.title')}</CardTitle>
          <CardDescription>{noteId ? t('search.editDNDesc') : t('deliveryNote.description')}</CardDescription>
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
                    <TableCell className="font-medium">{item.inventoryItem.itemName} - <span className="text-muted-foreground">{item.inventoryItem.category}</span></TableCell>
                    <TableCell className="text-center">{item.quantity} {t(`units.${item.inventoryItem.unit.toLowerCase()}`, item.inventoryItem.unit)}</TableCell>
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
        <Button onClick={handleSave} disabled={items.length === 0 || !beneficiary || !date}>
          <Save className="mr-2 h-4 w-4" />
          {noteId ? t('itemForm.saveChanges') : t('deliveryNote.saveAndPreview')}
        </Button>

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
