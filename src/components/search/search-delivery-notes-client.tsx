'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Eye, Edit, Ban } from 'lucide-react';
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

interface SearchDeliveryNotesClientProps {
  initialNotes: DeliveryNote[];
  beneficiaries: Beneficiary[];
  warehouseId: string;
}

export function SearchDeliveryNotesClient({ initialNotes, beneficiaries, warehouseId }: SearchDeliveryNotesClientProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [beneficiaryFilter, setBeneficiaryFilter] = useState('all');
  const [selectedNote, setSelectedNote] = useState<DeliveryNote | null>(null);

  const [cancellationReason, setCancellationReason] = useState('');
  const [noteToCancel, setNoteToCancel] = useState<DeliveryNote | null>(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancellationNotePreview, setCancellationNotePreview] = useState<CancellationNote | null>(null);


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
            note.items.some(item => item.inventoryItem.item_name.toLowerCase().includes(lowerSearchTerm))
          );
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [initialNotes, searchTerm, beneficiaryFilter]);

  const handleEdit = (noteId: string) => {
    router.push(`/warehouse/${warehouseId}/delivery-note?id=${noteId}`);
  };

  const handleCancel = async () => {
    if (!noteToCancel || !cancellationReason.trim()) {
        toast({ variant: 'destructive', title: t('adminDashboard.error'), description: t('search.cancelReasonRequired') });
        return;
    }
    const result = await createCancellationNoteAction(noteToCancel.id, warehouseId, cancellationReason);
    if (result.success) {
      toast({
        title: t('adminDashboard.success'),
        description: result.message,
      });
      setShowCancelDialog(false);
      setNoteToCancel(null);
      setCancellationReason('');
      if (result.cancellationNote) {
        setCancellationNotePreview(result.cancellationNote);
      }
    } else {
      toast({
        variant: 'destructive',
        title: t('adminDashboard.error'),
        description: result.message,
      });
    }
  };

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
                          filteredNotes.map((note) => (
                          <TableRow key={note.id} className={note.status === 'cancelled' ? 'bg-muted/50 text-muted-foreground' : ''}>
                              <TableCell className="font-mono">{note.id}</TableCell>
                              <TableCell>{format(new Date(note.date), 'dd/MM/yyyy')}</TableCell>
                              <TableCell>{note.beneficiary}</TableCell>
                              <TableCell>
                                <Badge variant={note.status === 'valid' ? 'secondary' : 'outline'} className={note.status === 'valid' ? 'bg-green-500/20 text-green-700 border-green-500/30' : ''}>
                                    {note.status === 'valid' ? t('search.statusValid') : t('search.statusCancelled')}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                              <div className="flex gap-2 justify-end">
                                  <DialogTrigger asChild>
                                      <Button variant="outline" size="sm" onClick={() => setSelectedNote(note)}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      {t('search.view')}
                                      </Button>
                                  </DialogTrigger>
                                  <Button variant="secondary" size="sm" onClick={() => handleEdit(note.id)} disabled={note.status === 'cancelled'}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      {t('search.edit')}
                                  </Button>
                                  <Button variant="destructive" size="sm" disabled={note.status === 'cancelled'} onClick={() => { setNoteToCancel(note); setShowCancelDialog(true); }}>
                                    <Ban className="mr-2 h-4 w-4" />
                                    {t('search.cancelDN')}
                                  </Button>
                              </div>
                              </TableCell>
                          </TableRow>
                          ))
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
        <DialogContent>
            <DialogHeader>
            <DialogTitle>{t('search.cancelDNTitle')}</DialogTitle>
            <DialogDescription>{t('search.cancelDNDesc')} <strong>{noteToCancel?.id}</strong>?</DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-4">
              <Label htmlFor="cancel-reason" className="text-right">
                {t('search.cancelReason')}
              </Label>
              <Textarea
                id="cancel-reason"
                placeholder={t('search.cancelReasonPlaceholder')}
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                className="col-span-3"
              />
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => setShowCancelDialog(false)}>{t('warehouse.cancel')}</Button>
                <Button variant="destructive" onClick={handleCancel}>{t('search.confirmCancellation')}</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancellationNotePreview} onOpenChange={() => setCancellationNotePreview(null)}>
        <DialogContent className="max-w-4xl p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>{t('search.cancellationNotePreviewTitle')}</DialogTitle>
          </DialogHeader>
          {cancellationNotePreview && <CancellationNotePreview note={cancellationNotePreview} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
