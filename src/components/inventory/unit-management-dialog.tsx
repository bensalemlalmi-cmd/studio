'use client';

import React, { useState, useEffect, useActionState, useRef } from 'react';
import type { Unit } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { addUnitAction, deleteUnitAction } from '@/app/actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PlusCircle, Trash2, Search } from 'lucide-react';

interface UnitManagementDialogProps {
    units: Unit[];
    warehouseId: string;
    children: React.ReactNode;
}

export function UnitManagementDialog({ units, warehouseId, children }: UnitManagementDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [addState, addAction] = useActionState(addUnitAction, { success: false, message: '', errors: {} });
    const addFormRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (open) {
          setSearchTerm(''); // Reset search on open
        }
    }, [open]);

    useEffect(() => {
        if (addState?.success) {
            toast({ title: t('adminDashboard.success'), description: addState.message });
            addFormRef.current?.reset();
        } else if (addState?.message && !addState.errors) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: addState.message });
        }
    }, [addState, toast, t]);
    
    const handleDelete = async (id: number) => {
        const result = await deleteUnitAction(id, warehouseId);
        if (result.success) {
            toast({ title: t('adminDashboard.success'), description: result.message });
        } else {
            const errorMessage = result.message === 'Cannot delete a unit that is in use by an inventory item.'
                ? t('unitManagement.deleteErrorUsed')
                : (result.message || t('adminDashboard.error'));
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: errorMessage });
        }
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
                         {filteredUnits.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">{searchTerm ? t('deliveryNote.noResults') : t('unitManagement.noUnits')}</p>
                        ) : (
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
                                                    <AlertDialogAction onClick={() => handleDelete(u.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                    
                     <div className="border-t pt-4">
                        <p className="text-sm font-medium mb-2">{t('unitManagement.addUnit')}</p>
                        <form action={addAction} ref={addFormRef} className="flex gap-2">
                            <Input name="name" placeholder={t('unitManagement.namePlaceholder')} required />
                            <input type="hidden" name="warehouseId" value={warehouseId} />
                            <Button type="submit" size="icon"><PlusCircle className="h-4 w-4" /></Button>
                        </form>
                        {addState?.errors?.name && <p className="text-sm text-destructive mt-1">{addState.errors.name[0]}</p>}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
