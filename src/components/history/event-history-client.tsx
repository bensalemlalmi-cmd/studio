'use client';

import { useState, useMemo, useEffect } from 'react';
import { useLanguage } from '@/context/language-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ArrowDownCircle, ArrowUpCircle, Search, SlidersHorizontal } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { WarehouseEvent, DeliveryNote, CancellationNote, InventoryCountReport, PurchaseOrder, DeliveryNoteItem } from '@/lib/types';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';

interface EventHistoryClientProps {
    warehouseId: string;
    warehouseName: string;
}

function HistorySkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </CardHeader>
            <CardContent className="space-y-4">
                 <Skeleton className="h-10 w-full" />
                <Skeleton className="h-[60vh] w-full" />
            </CardContent>
        </Card>
    );
}

export function EventHistoryClient({ warehouseId, warehouseName }: EventHistoryClientProps) {
    const { t, language } = useLanguage();
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    
    // Data Fetching
    const deliveryNotesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'deliveryNotes'), where('warehouseId', '==', warehouseId));
    }, [firestore, user, warehouseId]);
    
    const cancellationNotesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'cancellationNotes'), where('warehouseId', '==', warehouseId));
    }, [firestore, user, warehouseId]);

    const inventoryCountsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'inventoryCounts'), where('warehouseName', '==', warehouseName));
    }, [firestore, user, warehouseName]);

    const completedPOsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'purchaseOrders'), where('warehouseId', '==', warehouseId), where('status', '==', 'completed'));
    }, [firestore, user, warehouseId]);

    const { data: deliveryNotes, isLoading: deliveryNotesLoading, error: deliveryNotesError } = useCollection<DeliveryNote>(deliveryNotesQuery);
    const { data: cancellationNotes, isLoading: cancellationNotesLoading, error: cancellationNotesError } = useCollection<CancellationNote>(cancellationNotesQuery);
    const { data: inventoryCounts, isLoading: inventoryCountsLoading, error: inventoryCountsError } = useCollection<InventoryCountReport>(inventoryCountsQuery);
    const { data: completedPOs, isLoading: completedPOsLoading, error: completedPOsError } = useCollection<PurchaseOrder>(completedPOsQuery);

    useEffect(() => {
        if (deliveryNotesError) toast({ variant: "destructive", title: "Error", description: deliveryNotesError.message });
        if (cancellationNotesError) toast({ variant: "destructive", title: "Error", description: cancellationNotesError.message });
        if (inventoryCountsError) toast({ variant: "destructive", title: "Error", description: inventoryCountsError.message });
        if (completedPOsError) toast({ variant: "destructive", title: "Error", description: completedPOsError.message });
    }, [deliveryNotesError, cancellationNotesError, inventoryCountsError, completedPOsError, toast]);
    
    const isLoading = isUserLoading || deliveryNotesLoading || cancellationNotesLoading || inventoryCountsLoading || completedPOsLoading;

    const events = useMemo(() => {
        const constructedEvents: WarehouseEvent[] = [];
        
        (deliveryNotes || []).forEach(note => {
            if (note.date && (note.status === 'valid' || note.status === 'partially-cancelled')) {
                (note.items || []).forEach((item: DeliveryNoteItem) => {
                    constructedEvents.push({
                        date: (note.date as any).toDate(),
                        type: 'Sortie',
                        description: `${item.quantity} x ${item.inventoryItem.itemName} (${item.inventoryItem.category})`,
                        details: `Bon de Sortie N°: ${note.id} | Bénéficiaire: ${note.beneficiary}`,
                    });
                });
            }
        });

        (cancellationNotes || []).forEach(note => {
            const itemsSummary = (note.itemsReturned || []).map(i => `${i.quantity} x ${i.inventoryItem.itemName}`).join(', ');
             if (note.date) {
                constructedEvents.push({
                    date: (note.date as any).toDate(),
                    type: 'Entrée',
                    description: `Retour pour Bon de Sortie N°: ${note.originalNoteId}`,
                    details: itemsSummary || `Motif: ${note.reason}`,
                });
             }
        });
      
        (inventoryCounts || []).forEach(count => {
             if (count.date) {
                constructedEvents.push({
                    date: (count.date as any).toDate(),
                    type: 'Ajustement',
                    description: `Ajustement d'inventaire N°: ${count.id}`,
                    details: `${Array.isArray(count.items) ? count.items.length : 0} article(s) ajusté(s).`,
                });
             }
        });

        (completedPOs || []).forEach(po => {
            if (po.date) {
                (po.items || []).forEach(item => {
                    constructedEvents.push({
                        date: (po.date as any).toDate(),
                        type: 'Entrée',
                        description: `Réception de ${item.quantity} x ${item.itemName}`,
                        details: `Bon de Commande N°: ${po.id}`,
                    });
                });
            }
        });

        return constructedEvents.sort((a, b) => b.date.getTime() - a.date.getTime());

    }, [deliveryNotes, cancellationNotes, inventoryCounts, completedPOs]);

    const filteredEvents = events.filter(event => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        const searchWords = lowerCaseSearchTerm.split(' ').filter(word => word.length > 0);

        if (searchWords.length === 0) {
            return true;
        }

        const eventText = `
            ${event.description} 
            ${event.details} 
            ${event.type}
        `.toLowerCase();
        
        return searchWords.every(word => eventText.includes(word));
    });

    if (isLoading) {
        return <HistorySkeleton />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('history.title')}</CardTitle>
                <CardDescription>{t('history.description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder={t('history.searchPlaceholder')}
                        className="w-full pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <ScrollArea className="h-[60vh] pr-4">
                    {filteredEvents.length === 0 ? (
                         <div className="flex h-[50vh] items-center justify-center">
                            <p className="text-muted-foreground">{searchTerm ? t('deliveryNote.noResults') : t('history.noEvents')}</p>
                        </div>
                    ) : (
                        <div className="relative pl-6">
                            <div className="absolute left-[35px] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
                            
                            {filteredEvents.map((event, index) => (
                                <div key={index} className="relative mb-8 flex items-start gap-6">
                                    <div className="absolute left-[35px] top-2.5 z-10 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-background">
                                        {event.type === 'Entrée' ? (
                                            <ArrowDownCircle className="h-5 w-5 text-green-500" />
                                        ) : event.type === 'Sortie' ? (
                                            <ArrowUpCircle className="h-5 w-5 text-red-500" />
                                        ) : (
                                            <SlidersHorizontal className="h-5 w-5 text-blue-500" />
                                        )}
                                    </div>
                                    <div className="text-right w-20 flex-shrink-0 pt-1">
                                        <p className="text-sm font-medium text-muted-foreground">
                                            {format(event.date, 'dd MMM', { locale: language === 'fr' ? fr : undefined })}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {format(event.date, 'yyyy')}
                                        </p>
                                    </div>
                                    <div className="flex-grow rounded-lg border bg-card p-4">
                                        <div className="flex items-center justify-between">
                                            <p className="font-semibold">{event.description}</p>
                                            <Badge variant={event.type === 'Entrée' ? 'secondary' : event.type === 'Sortie' ? 'destructive' : 'default'} className={event.type === 'Entrée' ? 'bg-green-500/10 text-green-700 border-green-500/20' : event.type === 'Sortie' ? 'bg-red-500/10 text-red-700 border-red-500/20' : 'bg-blue-500/10 text-blue-700 border-blue-500/20'}>
                                                {event.type === 'Entrée' ? t('history.entry') : event.type === 'Sortie' ? t('history.exit') : t('history.adjustment')}
                                            </Badge>
                                        </div>
                                        <p className="mt-1 text-sm text-muted-foreground">{event.details}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </CardContent>
        </Card>
    );
}
