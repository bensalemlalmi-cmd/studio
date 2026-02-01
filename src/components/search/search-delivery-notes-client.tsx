'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Eye, Edit } from 'lucide-react';
import type { DeliveryNote, Beneficiary } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { format } from 'date-fns';
import { DeliveryNotePreview } from '../delivery-note/delivery-note-preview';

interface SearchDeliveryNotesClientProps {
  initialNotes: DeliveryNote[];
  beneficiaries: Beneficiary[];
  warehouseId: string;
}

export function SearchDeliveryNotesClient({ initialNotes, beneficiaries, warehouseId }: SearchDeliveryNotesClientProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [beneficiaryFilter, setBeneficiaryFilter] = useState('all');
  const [selectedNote, setSelectedNote] = useState<DeliveryNote | null>(null);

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

  return (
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
                        <TableHead className="text-right">{t('adminDashboard.actions')}</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {filteredNotes.length > 0 ? (
                        filteredNotes.map((note) => (
                        <TableRow key={note.id}>
                            <TableCell className="font-mono">{note.id}</TableCell>
                            <TableCell>{format(new Date(note.date), 'dd/MM/yyyy')}</TableCell>
                            <TableCell>{note.beneficiary}</TableCell>
                            <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={() => setSelectedNote(note)}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    {t('search.view')}
                                    </Button>
                                </DialogTrigger>
                                <Button variant="secondary" size="sm" onClick={() => handleEdit(note.id)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    {t('search.edit')}
                                </Button>
                            </div>
                            </TableCell>
                        </TableRow>
                        ))
                    ) : (
                        <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center">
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
  );
}
