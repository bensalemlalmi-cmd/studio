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
import { PlusCircle, Trash2 } from 'lucide-react';

interface VehicleManagementDialogProps {
    vehicles: Vehicle[];
    warehouseId: string;
    children: React.ReactNode;
}

export function VehicleManagementDialog({ vehicles, warehouseId, children }: VehicleManagementDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [addState, addAction] = useActionState(addVehicleAction, { success: false, message: '', errors: {} });
    const addFormRef = useRef<HTMLFormElement>(null);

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
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('vehicleManagement.title')}</DialogTitle>
                    <DialogDescription>{t('vehicleManagement.description')}</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4">
                    <form action={addAction} ref={addFormRef} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <Input name="registrationNumber" placeholder={t('vehicleManagement.registrationNumber')} required className="sm:col-span-2" />
                        <Input name="type" placeholder={t('vehicleManagement.type')} required />
                        <input type="hidden" name="warehouseId" value={warehouseId} />
                        <Button type="submit" className="sm:col-span-3"><PlusCircle className="mr-2 h-4 w-4" />{t('vehicleManagement.addVehicle')}</Button>
                    </form>
                    {addState?.errors?.registrationNumber && <p className="text-sm text-destructive -mt-2">{addState.errors.registrationNumber[0]}</p>}
                    {addState?.errors?.type && <p className="text-sm text-destructive -mt-2">{addState.errors.type[0]}</p>}

                    <ScrollArea className="h-64 border rounded-md p-2">
                         {vehicles.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">{t('vehicleManagement.noVehicles')}</p>
                        ) : (
                            <div className="space-y-2">
                                {vehicles.map((v) => (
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
                </div>
            </DialogContent>
        </Dialog>
    );
}
