'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import type { Store, User } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AUTH_DOMAIN } from '@/lib/config';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';

const addUserFormSchema = z.object({
    username: z.string().min(1, 'Username is required'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.string().min(1, 'Role is required'),
    warehouse: z.string().optional(),
}).refine(data => {
    if (data.role === 'Employé' && !data.warehouse) {
        return false;
    }
    return true;
}, {
    message: "Warehouse is required for 'Employé' role",
    path: ['warehouse'],
});

type AddUserFormValues = z.infer<typeof addUserFormSchema>;

export function AddUserForm({ stores, onFinished }: { stores: Store[], onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();

    const [isLoading, setIsLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const [authDomain, setAuthDomain] = useState(AUTH_DOMAIN);
    useEffect(() => {
        const storedDomain = localStorage.getItem('auth_domain');
        if (storedDomain) {
            setAuthDomain(storedDomain);
        }
    }, []);

    const form = useForm<AddUserFormValues>({
        resolver: zodResolver(addUserFormSchema),
        defaultValues: {
            username: '',
            password: '',
            role: 'Employé',
            warehouse: stores.length > 0 ? stores[0].storeName : '',
        },
    });

    const selectedRole = form.watch('role');
    
    const onSubmit = async (values: AddUserFormValues) => {
        if (!firestore) {
            setFormError("Firestore not available. Please try again later.");
            return;
        }

        setIsLoading(true);
        setFormError(null);

        const email = `${values.username.trim()}${authDomain}`;
        
        // Use a temporary app instance to create user without signing out the admin
        const tempAppName = `temp-user-creation-${Date.now()}`;
        const tempApp = initializeApp(firebaseConfig, tempAppName);
        const tempAuth = getAuth(tempApp);

        try {
            // 1. Create user in the temporary auth instance
            const userCredential = await createUserWithEmailAndPassword(tempAuth, email, values.password);
            const newUser = userCredential.user;

            // 2. Send verification email
            await sendEmailVerification(newUser);

            // 3. Create user document in Firestore using the main instance
            const newUserDoc: Omit<User, 'id'> = {
                email: values.username.trim(),
                role: values.role as 'Admin' | 'Employé',
                warehouse: values.role === 'Employé' ? values.warehouse : '',
            };
            await setDoc(doc(firestore, 'users', newUser.uid), newUserDoc);

            toast({ title: t('adminDashboard.success'), description: t('adminDashboard.userCreatedVerify') });
            onFinished();

        } catch (error: any) {
            if (error.code === 'auth/email-already-in-use') {
                setFormError(t('adminDashboard.usernameTaken'));
            } else if (error.code === 'auth/weak-password') {
                setFormError(t('login.weakPassword'));
            }
             else {
                setFormError(error.message);
            }
        } finally {
            setIsLoading(false);
            // 4. Cleanup temporary app
            await deleteApp(tempApp);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField control={form.control} name="username" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('adminDashboard.username')}</FormLabel>
                        <FormControl><Input placeholder={t('login.usernamePlaceholder')} {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('login.passwordLabel')}</FormLabel>
                        <FormControl><Input type="password" {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="role" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('adminDashboard.role')}</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                                <SelectTrigger id="role"><SelectValue placeholder={t('adminDashboard.selectRole')} /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Admin">{t('adminDashboard.admin')}</SelectItem>
                                <SelectItem value="Employé">{t('adminDashboard.employee')}</SelectItem>
                            </SelectContent>
                        </Select>
                        <FormMessage />
                    </FormItem>
                )} />

                {selectedRole === 'Employé' && (
                    <FormField control={form.control} name="warehouse" render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('adminDashboard.assignWarehouse')}</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ''}>
                                <FormControl>
                                    <SelectTrigger id="warehouse"><SelectValue placeholder={t('adminDashboard.selectWarehouse')} /></SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {stores.map(store => (
                                        <SelectItem key={store.id} value={store.storeName}>{store.storeName}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                )}

                {formError && (
                    <Alert variant="destructive"><AlertDescription>{formError}</AlertDescription></Alert>
                )}

                <DialogFooter>
                    <Button type="submit" disabled={isLoading}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {t('adminDashboard.addNewUser')}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
