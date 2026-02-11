'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Eye, Edit, Ban, MoreHorizontal, Trash2 } from 'lucide-react';
import type { DeliveryNote, Beneficiary, CancellationNote } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { DeliveryNotePreview } from '../delivery-note/delivery-note-preview';
import { useToast } from '@/hooks/use-toast';
import { createCancellationNoteAction } from '@/app/actions';
import { Badge } from '../ui/badge';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { CancellationNotePreview } from './cancellation-note-preview';
import { useFirestore, useUser, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';


function SearchDNotesSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </CardHeader>
            <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                    <Skeleton className="h-10 flex-grow" />
                    <Skeleton className="h-10 w-full sm:w-[240px]" />
                </div>
                <Skeleton className="h-[60vh] w-full" />
            </CardContent>
        </Card>
    )
}

function CancellationDialog({ note, warehouseId, onOpenChange, onCancelSuccess }: { note: DeliveryNote; warehouseId: string; onOpenChange: (open: boolean) => void; onCancelSuccess: (note: CancellationNote) => void; }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [reason, setReason] = useState('');
    const [returnedQuantities, setReturnedQuantities] = useState<Record<string, number>>({});
    const items = note.items || [];

    useEffect(() => {
        const initialQtys: Record<string, number> = {};
        items.forEach(item => {
            initialQtys[item.inventoryItem.id] = 0;
        });
        setReturnedQuantities(initialQtys);
        setReason('');
    }, [note, items]);

    const handleQuantityChange = (itemId: string, value: string, maxQuantity: number) => {
        const newQuantity = parseInt(value, 10);
        if (isNaN(newQuantity) || newQuantity < 0) {
             setReturnedQuantities(prev => ({ ...prev, [itemId]: 0 }));
        } else if (newQuantity > maxQuantity) {
            setReturnedQuantities(prev => ({ ...prev, [itemId]: maxQuantity }));
        } else {
            setReturnedQuantities(prev => ({ ...prev, [itemId]: newQuantity }));
        }
    };

    const handleConfirm = async () => {
        if (!reason.trim()) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: t('search.cancelReasonRequired') });
            return;
        }

        const itemsToReturn = Object.entries(returnedQuantities)
            .map(([itemId, quantity]) => ({
                inventoryItemId: itemId,
                quantity,
            }))
            .filter(item => item.quantity > 0);

        if (itemsToReturn.length === 0) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: t('search.noItemsToReturnError') });
            return;
        }
        
        const itemsToReturnJSON = JSON.stringify(itemsToReturn);
        
        const result = await createCancellationNoteAction(note.id, warehouseId, reason, itemsToReturnJSON);
        
        if (result.success && result.cancellationNote) {
            toast({ title: t('adminDashboard.success'), description: result.message });
            onOpenChange(false);
            onCancelSuccess(result.cancellationNote);
        } else {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
        }
    };

    return (
        <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
                <DialogTitle>{t('search.cancelDNTitle')}</DialogTitle>
                <DialogDescription>{t('search.cancelDNDescPartial')} <strong>{note.id}</strong>.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="cancel-reason">{t('search.cancelReason')}</Label>
                    <Textarea id="cancel-reason" placeholder={t('search.cancelReasonPlaceholder')} value={reason} onChange={(e) => setReason(e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label>{t('search.itemsToReturn')}</Label>
                    <ScrollArea className="h-[250px] border rounded-md p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('search.item')}</TableHead>
                                    <TableHead className="text-center">{t('search.quantityIssued')}</TableHead>
                                    <TableHead className="text-center">{t('search.quantityToReturn')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.map(item => (
                                    <TableRow key={item.inventoryItem.id}>
                                        <TableCell>{item.inventoryItem.itemName}</TableCell>
                                        <TableCell className="text-center">{item.quantity}</TableCell>
                                        <TableCell className="text-center">
                                            <Input
                                                type="number"
                                                value={returnedQuantities[item.inventoryItem.id] ?? 0}
                                                onChange={(e) => handleQuantityChange(item.inventoryItem.id, e.target.value, item.quantity)}
                                                min="0"
                                                max={item.quantity}
                                                className="w-24 mx-auto"
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}>{t('warehouse.cancel')}</Button>
                <Button variant="destructive" onClick={handleConfirm}>{t('search.confirmCancellation')}</Button>
            </DialogFooter>
        </DialogContent>
    );
}

interface SearchDeliveryNotesClientProps {
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
}

export function SearchDeliveryNotesClient({ warehouseId, userRole }: SearchDeliveryNotesClientProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  const [searchTerm, setSearchTerm] = useState('');
  const [beneficiaryFilter, setBeneficiaryFilter] = useState('all');
  const [selectedNote, setSelectedNote] = useState<DeliveryNote | null>(null);
  const [noteToCancel, setNoteToCancel] = useState<DeliveryNote | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<DeliveryNote | null>(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancellationNotePreview, setCancellationNotePreview] = useState<CancellationNote | null>(null);

  const notesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'deliveryNotes'), where('warehouseId', '==', warehouseId));
  }, [firestore, user, warehouseId]);

  const beneficiariesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'beneficiaries');
  }, [firestore, user]);

  const { data: notesData, isLoading: notesLoading, error: notesError } = useCollection<DeliveryNote>(notesQuery);
  const { data: beneficiariesData, isLoading: beneficiariesLoading, error: beneficiariesError } = useCollection<Beneficiary>(beneficiariesQuery);

  const isLoading = isUserLoading || notesLoading || beneficiariesLoading;
  const initialNotes = notesData || [];
  const beneficiaries = beneficiariesData || [];
  
  useEffect(() => {
    if (notesError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load delivery notes: ${notesError.message}` });
    if (beneficiariesError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load beneficiaries: ${beneficiariesError.message}` });
  }, [notesError, beneficiariesError, toast]);

  const filteredNotes = useMemo(() => {
    return initialNotes
      .filter(note => {
        if (beneficiaryFilter !== 'all' && note.beneficiary !== beneficiaryFilter) {
          return false;
        }
        if (searchTerm) {
          const lowerSearchTerm = searchTerm.toLowerCase();
          return (
            note.id.toLowerCase().includes(lowerSearchTerm) ||
            note.beneficiary.toLowerCase().includes(lowerSearchTerm) ||
            (note.items || []).some(item => item.inventoryItem.itemName.toLowerCase().includes(lowerSearchTerm))
          );
        }
        return true;
      })
      .sort((a, b) => {
        const dateA = a.date ? (a.date as any).toDate() : new Date(0);
        const dateB = b.date ? (b.date as any).toDate() : new Date(0);
        return dateB.getTime() - dateA.getTime();
      });
  }, [initialNotes, searchTerm, beneficiaryFilter]);

  const handleEdit = (noteId: string) => {
    router.push(`/warehouse/${warehouseId}/delivery-note?id=${noteId}`);
  };

  const handleDeleteNote = () => {
    if (!noteToDelete || !firestore) return;

    const noteRef = doc(firestore, 'deliveryNotes', noteToDelete.id);
    deleteDocumentNonBlocking(noteRef);

    toast({
        title: t('adminDashboard.success'),
        description: `Le bon de sortie N° ${noteToDelete.id} a été supprimé.`,
    });

    setNoteToDelete(null); // Close the dialog
  };

  const statusMap: Record<DeliveryNote['status'], { text: string; variant: 'secondary' | 'outline' | 'destructive'; className: string; }> = {
    valid: { text: t('search.statusValid'), variant: 'secondary', className: 'bg-green-500/20 text-green-700 border-green-500/30' },
    cancelled: { text: t('search.statusCancelled'), variant: 'outline', className: '' },
    'partially-cancelled': { text: t('search.statusPartiallyCancelled'), variant: 'destructive', className: 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30' }
  };
  
  if (isLoading) {
    return <SearchDNotesSkeleton />;
  }

  return (
    <>
      <Dialog onOpenChange={(isOpen) => !isOpen && setSelectedNote(null)}>
          <Card>
              <CardHeader>
                  <CardTitle>{t('search.deliveryNoteTitle')}</CardTitle>
                  <CardDescription>{t('search.deliveryNoteDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                  <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <div className="relative flex-grow">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                      placeholder={t('search.searchPlaceholderDN')}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                      />
                  </div>
                  <Select value={beneficiaryFilter} onValueChange={setBeneficiaryFilter}>
                      <SelectTrigger className="w-full sm:w-[240px]">
                      <SelectValue placeholder={t('deliveryNote.beneficiary')} />
                      </SelectTrigger>
                      <SelectContent>
                      <SelectItem value="all">{t('search.allBeneficiaries')}</SelectItem>
                      {beneficiaries.map((b) => (
                          <SelectItem key={b.id} value={b.name}>
                          {b.name}
                          </SelectItem>
                      ))}
                      </SelectContent>
                  </Select>
                  </div>
                  
                  <ScrollArea className="h-[60vh] border rounded-md">
                  <Table>
                      <TableHeader>
                      <TableRow>
                          <TableHead>{t('deliveryNote.noteNumber')}</TableHead>
                          <TableHead>{t('deliveryNote.date')}</TableHead>
                          <TableHead>{t('deliveryNote.beneficiary')}</TableHead>
                          <TableHead>{t('search.status')}</TableHead>
                          <TableHead className="text-right">{t('adminDashboard.actions')}</TableHead>
                      </TableRow>
                      </TableHeader>
                      <TableBody>
                      {filteredNotes.length > 0 ? (
                          filteredNotes.map((note) => {
                            const statusInfo = statusMap[note.status];
                            return (
                                <TableRow key={note.id} className={note.status === 'cancelled' ? 'bg-muted/50 text-muted-foreground' : ''}>
                                    <TableCell className="font-mono">{note.id}</TableCell>
                                    <TableCell>{note.date ? format((note.date as any).toDate(), 'dd/MM/yyyy') : ''}</TableCell>
                                    <TableCell>{note.beneficiary}</TableCell>
                                    <TableCell>
                                        <Badge variant={statusInfo.variant} className={statusInfo.className}>
                                            {statusInfo.text}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                       <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" className="h-8 w-8 p-0">
                                                    <span className="sr-only">Open menu</span>
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DialogTrigger asChild>
                                                    <DropdownMenuItem onSelect={() => setSelectedNote(note)}>
                                                        <Eye className="mr-2 h-4 w-4" />
                                                        <span>{t('search.view')}</span>
                                                    </DropdownMenuItem>
                                                </DialogTrigger>
                                                <DropdownMenuItem onClick={() => handleEdit(note.id)} disabled={note.status !== 'valid'}>
                                                    <Edit className="mr-2 h-4 w-4" />
                                                    <span>{t('search.edit')}</span>
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => { setNoteToCancel(note); setShowCancelDialog(true); }} disabled={note.status === 'cancelled'}>
                                                    <Ban className="mr-2 h-4 w-4" />
                                                    <span>{t('search.cancelDN')}</span>
                                                </DropdownMenuItem>
                                                {userRole === 'Admin' && (
                                                    <DropdownMenuItem onSelect={() => setNoteToDelete(note)} className="text-destructive focus:text-destructive-foreground focus:bg-destructive">
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        <span>{t('warehouse.delete')}</span>
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            )
                          })
                      ) : (
                          <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center">
                              {t('deliveryNote.noResults')}
                          </TableCell>
                          </TableRow>
                      )}
                      </TableBody>
                  </Table>
                  </ScrollArea>
              </CardContent>
          </Card>
          
          {selectedNote && (
              <DialogContent className="max-w-4xl p-0">
                  <DialogHeader className="p-6 pb-0">
                      <DialogTitle>{t('deliveryNote.previewTitle')} N° {selectedNote.id}</DialogTitle>
                  </DialogHeader>
                  <DeliveryNotePreview note={selectedNote} />
              </DialogContent>
          )}
      </Dialog>
      
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        {noteToCancel && (
            <CancellationDialog 
                note={noteToCancel}
                warehouseId={warehouseId}
                onOpenChange={setShowCancelDialog}
                onCancelSuccess={(cancellationNote) => {
                    setCancellationNotePreview(cancellationNote);
                }}
            />
        )}
      </Dialog>

      <Dialog open={!!cancellationNotePreview} onOpenChange={() => setCancellationNotePreview(null)}>
        <DialogContent className="max-w-4xl p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>{t('search.cancellationNotePreviewTitle')}</DialogTitle>
          </DialogHeader>
          {cancellationNotePreview && <CancellationNotePreview note={cancellationNotePreview} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!noteToDelete} onOpenChange={(open) => !open && setNoteToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{t('search.deleteDNTitle')}</AlertDialogTitle>
                <AlertDialogDescription>
                    {t('search.deleteDNDesc')} <strong>{noteToDelete?.id}</strong>?
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setNoteToDelete(null)}>{t('warehouse.cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteNote} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
