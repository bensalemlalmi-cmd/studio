'use client';

import { useState } from 'react';
import { useLanguage } from '@/context/language-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ArrowDownCircle, ArrowUpCircle, Search, SlidersHorizontal } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { WarehouseEvent } from '@/lib/types';


interface EventHistoryClientProps {
    events: WarehouseEvent[];
}

export function EventHistoryClient({ events }: EventHistoryClientProps) {
    const { t, language } = useLanguage();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredEvents = events.filter(event => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        const searchWords = lowerCaseSearchTerm.split(' ').filter(word => word.length > 0);

        if (searchWords.length === 0) {
            return true; // Show all events if search is empty
        }

        const eventText = `
            ${event.description} 
            ${event.details} 
            ${event.type}
        `.toLowerCase();
        
        // Check if all search words are present in the event text
        return searchWords.every(word => eventText.includes(word));
    });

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
                            {/* Timeline line */}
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
                                            {format(new Date(event.date), 'dd MMM', { locale: language === 'fr' ? fr : undefined })}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {format(new Date(event.date), 'yyyy')}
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
