'use client';

import React, { useState, useEffect, useActionState, useRef } from 'react';
import type { Vehicle } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { addVehicleAction, deleteVehicleAction } from '@/app/actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PlusCircle, Trash2, Search } from 'lucide-react';

interface VehicleManagementDialogProps {
    vehicles: Vehicle[];
    warehouseId: string;
    children: React.ReactNode;
}

export function VehicleManagementDialog({ vehicles, warehouseId, children }: VehicleManagementDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [addState, addAction] = useActionState(addVehicleAction, { success: false, message: '', errors: {} });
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
        const result = await deleteVehicleAction(id, warehouseId);
        if (result.success) {
            toast({ title: t('adminDashboard.success'), description: result.message });
        } else {
            const errorMessage = result.message === 'Cannot delete a vehicle that is linked to a delivery note.'
                ? t('vehicleManagement.deleteErrorUsed')
                : (result.message || t('adminDashboard.error'));
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: errorMessage });
        }
    };

    const filteredVehicles = vehicles.filter(v =>
        v.registrationNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.type.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('vehicleManagement.title')}</DialogTitle>
                    <DialogDescription>{t('vehicleManagement.description')}</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t('vehicleManagement.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>

                    <ScrollArea className="h-64 border rounded-md p-2">
                         {filteredVehicles.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">{searchTerm ? t('deliveryNote.noResults') : t('vehicleManagement.noVehicles')}</p>
                        ) : (
                            <div className="space-y-2">
                                {filteredVehicles.map((v) => (
                                    <div key={v.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                                        <div>
                                            <span className="font-mono text-sm">{v.registrationNumber}</span>
                                            <span className="text-sm text-muted-foreground ml-4">{v.type}</span>
                                        </div>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>{t('vehicleManagement.deleteTitle')}</AlertDialogTitle>
                                                    <AlertDialogDescription>{t('vehicleManagement.deleteDesc')} <strong>{v.registrationNumber} ({v.type})</strong>?</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(v.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                    
                     <div className="border-t pt-4">
                        <p className="text-sm font-medium mb-2">{t('vehicleManagement.addVehicle')}</p>
                        <form action={addAction} ref={addFormRef} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <Input name="registrationNumber" placeholder={t('vehicleManagement.registrationNumber')} required className="sm:col-span-2" />
                            <Input name="type" placeholder={t('vehicleManagement.type')} required />
                            <input type="hidden" name="warehouseId" value={warehouseId} />
                            <Button type="submit" className="sm:col-span-3"><PlusCircle className="mr-2 h-4 w-4" />{t('vehicleManagement.addVehicle')}</Button>
                        </form>
                        {(addState?.errors?.registrationNumber || addState?.errors?.type) && (
                            <div className="mt-2">
                                {addState?.errors?.registrationNumber && <p className="text-sm text-destructive">{addState.errors.registrationNumber[0]}</p>}
                                {addState?.errors?.type && <p className="text-sm text-destructive">{addState.errors.type[0]}</p>}
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}