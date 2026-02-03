'use client';

import React, { useState, useEffect } from 'react';
import type { Vehicle, DeliveryNote } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PlusCircle, Trash2, Search } from 'lucide-react';
import { useFirestore, useUser, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';

interface VehicleManagementDialogProps {
    vehicles: Vehicle[];
    warehouseId: string;
    children: React.ReactNode;
}

const addVehicleSchema = z.object({
    registrationNumber: z.string().min(1, 'Registration number is required'),
    type: z.string().min(1, 'Type is required'),
});
type AddVehicleFormValues = z.infer<typeof addVehicleSchema>;

export function VehicleManagementDialog({ vehicles, warehouseId, children }: VehicleManagementDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const { user } = useUser();
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [deliveryNotes, setDeliveryNotes] = useState<DeliveryNote[]>([]);
    
    const form = useForm<AddVehicleFormValues>({
        resolver: zodResolver(addVehicleSchema),
        defaultValues: { registrationNumber: '', type: '' },
    });
    
    useEffect(() => {
        if (open && user && firestore) {
          const unsubscribe = onSnapshot(collection(firestore, 'deliveryNotes'), (snapshot) => {
              setDeliveryNotes(snapshot.docs.map(doc => doc.data() as DeliveryNote));
          });
          return () => unsubscribe();
        }
    }, [open, user, firestore]);

    useEffect(() => {
        if (open) {
          setSearchTerm(''); // Reset search on open
          form.reset();
        }
    }, [open, form]);
    
    const handleDelete = async (vehicleId: string, registrationNumber: string) => {
        if (!firestore) return;

        const isUsed = deliveryNotes.some(note => 
            note.items.some(item => item.vehicleRegistration.startsWith(registrationNumber))
        );
    
        if (isUsed) {
            toast({
                variant: 'destructive',
                title: t('adminDashboard.error'),
                description: t('vehicleManagement.deleteErrorUsed')
            });
            return;
        }

        const vehicleRef = doc(firestore, 'vehicles', vehicleId);
        deleteDocumentNonBlocking(vehicleRef);
        toast({ title: t('adminDashboard.success'), description: "Vehicle deletion initiated." });
    };

    const handleAddVehicle = (values: AddVehicleFormValues) => {
        if (!firestore) return;
        const vehiclesCollection = collection(firestore, 'vehicles');
        addDocumentNonBlocking(vehiclesCollection, values);
        toast({ title: t('adminDashboard.success'), description: "Vehicle creation initiated." });
        form.reset();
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
                                                    <AlertDialogAction onClick={() => handleDelete(v.id, v.registrationNumber)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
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
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(handleAddVehicle)} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <FormField
                                    control={form.control}
                                    name="registrationNumber"
                                    render={({ field }) => (
                                        <FormItem className="sm:col-span-2">
                                            <FormControl>
                                                <Input placeholder={t('vehicleManagement.registrationNumber')} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="type"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Input placeholder={t('vehicleManagement.type')} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <Button type="submit" className="sm:col-span-3"><PlusCircle className="mr-2 h-4 w-4" />{t('vehicleManagement.addVehicle')}</Button>
                            </form>
                        </Form>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
