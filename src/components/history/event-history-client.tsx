'use client';

import { useLanguage } from '@/context/language-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import type { WarehouseEvent } from '@/lib/types';


interface EventHistoryClientProps {
    events: WarehouseEvent[];
}

export function EventHistoryClient({ events }: EventHistoryClientProps) {
    const { t, language } = useLanguage();

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('history.title')}</CardTitle>
                <CardDescription>{t('history.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-[60vh] pr-4">
                    {events.length === 0 ? (
                         <div className="flex h-[50vh] items-center justify-center">
                            <p className="text-muted-foreground">{t('history.noEvents')}</p>
                        </div>
                    ) : (
                        <div className="relative pl-6">
                            {/* Timeline line */}
                            <div className="absolute left-[35px] top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
                            
                            {events.map((event, index) => (
                                <div key={index} className="relative mb-8 flex items-start gap-6">
                                    <div className="absolute left-[35px] top-2.5 z-10 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-background">
                                        {event.type === 'Entrée' ? (
                                            <ArrowDownCircle className="h-5 w-5 text-green-500" />
                                        ) : (
                                            <ArrowUpCircle className="h-5 w-5 text-red-500" />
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
                                            <Badge variant={event.type === 'Entrée' ? 'secondary' : 'destructive'} className={event.type === 'Entrée' ? 'bg-green-500/10 text-green-700 border-green-500/20' : 'bg-red-500/10 text-red-700 border-red-500/20'}>
                                                {event.type === 'Entrée' ? t('history.entry') : t('history.exit')}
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
