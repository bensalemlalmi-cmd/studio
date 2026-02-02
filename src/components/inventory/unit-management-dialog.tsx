'use client';

import React, { useState, useEffect } from 'react';
import type { Unit, InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PlusCircle, Trash2, Search } from 'lucide-react';
import { useFirestore, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';

const addUnitSchema = z.object({
    name: z.string().min(1, 'Unit name is required'),
});
type AddUnitFormValues = z.infer<typeof addUnitSchema>;


interface UnitManagementDialogProps {
    units: Unit[];
    allItems: InventoryItem[];
    children: React.ReactNode;
}

export function UnitManagementDialog({ units, allItems, children }: UnitManagementDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    
    const form = useForm<AddUnitFormValues>({
        resolver: zodResolver(addUnitSchema),
        defaultValues: { name: '' },
    });

    useEffect(() => {
        if (open) {
          setSearchTerm(''); // Reset search on open
          form.reset();
        }
    }, [open, form]);
    
    const handleDelete = async (unitId: string, unitName: string) => {
        const isUsed = allItems.some(item => item.unit === unitName);
        if (isUsed) {
            toast({
                variant: 'destructive',
                title: t('adminDashboard.error'),
                description: t('unitManagement.deleteErrorUsed')
            });
            return;
        }

        if (!firestore) return;
        const unitRef = doc(firestore, 'units', unitId);
        deleteDocumentNonBlocking(unitRef);
        toast({ title: t('adminDashboard.success'), description: "Unit deletion initiated." });
    };

    const handleAddUnit = (values: AddUnitFormValues) => {
        if (!firestore) return;
        const unitsCollection = collection(firestore, 'units');
        addDocumentNonBlocking(unitsCollection, { name: values.name });
        toast({ title: t('adminDashboard.success'), description: "Unit creation initiated." });
        form.reset();
    };

    const filteredUnits = units.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('unitManagement.title')}</DialogTitle>
                    <DialogDescription>{t('unitManagement.description')}</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t('unitManagement.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    <ScrollArea className="h-64 border rounded-md p-2">
                         {filteredUnits.length > 0 ? (
                            <div className="space-y-2">
                                {filteredUnits.map((u) => (
                                    <div key={u.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                                        <span className="text-sm font-medium">{u.name}</span>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>{t('unitManagement.deleteTitle')}</AlertDialogTitle>
                                                    <AlertDialogDescription>{t('unitManagement.deleteDesc')} <strong>{u.name}</strong>?</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(u.id, u.name)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">{searchTerm ? t('deliveryNote.noResults') : t('unitManagement.noUnits')}</p>
                        )}
                    </ScrollArea>
                    
                     <div className="border-t pt-4">
                        <p className="text-sm font-medium mb-2">{t('unitManagement.addUnit')}</p>
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(handleAddUnit)} className="flex gap-2">
                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem className="flex-grow">
                                            <FormControl>
                                                <Input placeholder={t('unitManagement.namePlaceholder')} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="submit" size="icon"><PlusCircle className="h-4 w-4" /></Button>
                            </form>
                        </Form>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
