'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import type { Store } from '@/lib/types';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';

import { useFirestore } from '@/firebase';
import { firebaseConfig } from '@/firebase/config';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';


const addUserFormSchema = z.object({
  username: z.string().min(1, 'Username is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  role: z.string().min(1, 'Role is required'),
  warehouse: z.string().optional(),
}).refine(data => {
    if (data.role === 'Employé' && !data.warehouse) {
        return false;
    }
    return true;
}, {
    message: "Warehouse is required for role 'Employé'",
    path: ['warehouse'],
});

type AddUserFormValues = z.infer<typeof addUserFormSchema>;

const AUTH_DOMAIN = '@inventory.system';

export function AddUserForm({ stores, onFinished }: { stores: Store[], onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isPending, setIsPending] = useState(false);
    
    const form = useForm<AddUserFormValues>({
        resolver: zodResolver(addUserFormSchema),
        defaultValues: {
            username: '',
            password: '',
            role: 'Employé',
            warehouse: '',
        },
    });

    const selectedRole = form.watch('role');

    const processSubmit = async (data: AddUserFormValues) => {
        setIsPending(true);
        
        const tempAppName = `temp-user-creation-${Date.now()}`;
        const tempApp = initializeApp(firebaseConfig, tempAppName);
        const tempAuth = getAuth(tempApp);
        
        try {
            const email = `${data.username.trim()}${AUTH_DOMAIN}`;
            const userCredential = await createUserWithEmailAndPassword(tempAuth, email, data.password);
            const user = userCredential.user;

            const userData = {
                email: data.username.trim(),
                role: data.role,
                warehouse: data.role === 'Employé' ? data.warehouse : '',
            };

            if (!firestore) {
                throw new Error("Firestore is not available.");
            }
            
            await setDoc(doc(firestore, "users", user.uid), userData);
            
            toast({ title: t('adminDashboard.success'), description: "User created successfully." });
            form.reset();
            onFinished();

        } catch (error: any) {
            let errorMessage = "An unknown error occurred.";
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = "This username is already taken.";
            } else if (error.message) {
                errorMessage = error.message;
            }
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: errorMessage });
        } finally {
            setIsPending(false);
            try {
                await deleteApp(tempApp);
            } catch (e) {
                console.error("Failed to delete temporary Firebase app", e);
            }
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(processSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('adminDashboard.username')}</FormLabel>
                            <FormControl>
                                <Input {...field} placeholder={t('login.usernamePlaceholder')} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('login.passwordLabel')}</FormLabel>
                            <FormControl>
                                <Input type="password" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('adminDashboard.role')}</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                    <SelectTrigger><SelectValue placeholder={t('adminDashboard.selectRole')} /></SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="Admin">{t('adminDashboard.admin')}</SelectItem>
                                    <SelectItem value="Employé">{t('adminDashboard.employee')}</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            
                {selectedRole === 'Employé' && (
                    <FormField
                        control={form.control}
                        name="warehouse"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('adminDashboard.assignWarehouse')}</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value || ''}>
                                    <FormControl>
                                        <SelectTrigger><SelectValue placeholder={t('adminDashboard.selectWarehouse')} /></SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {stores.map(store => (
                                            <SelectItem key={store.id} value={store.storeName}>{store.storeName}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                 <DialogFooter>
                    <Button type="submit" disabled={isPending}>
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {t('adminDashboard.addNewUser')}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
