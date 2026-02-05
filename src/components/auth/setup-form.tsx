'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import type { User } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth, useFirestore } from '@/firebase';
import { doc, writeBatch, getDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { createSessionAction } from '@/app/actions';

const setupFormSchema = z.object({
    username: z.string().min(3, 'Username must be at least 3 characters').regex(/^[a-z0-9_.-]+$/, 'Username can only contain lowercase letters, numbers, and . - _'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
});

type SetupFormValues = z.infer<typeof setupFormSchema>;

export function SetupForm() {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const auth = useAuth();
    const router = useRouter();

    const [isLoading, setIsLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const form = useForm<SetupFormValues>({
        resolver: zodResolver(setupFormSchema),
        defaultValues: {
            username: '',
            email: '',
            password: '',
        },
    });
    
    const onSubmit = async (values: SetupFormValues) => {
        if (!firestore || !auth) {
            setFormError("Firestore or Auth not available. Please try again later.");
            return;
        }

        setIsLoading(true);
        setFormError(null);

        const email = values.email.trim();
        const username = values.username.trim().toLowerCase();
        
        // Check if username is already taken
        const usernameRef = doc(firestore, "usernames", username);
        const usernameSnap = await getDoc(usernameRef);
        if (usernameSnap.exists()) {
            form.setError("username", { type: "manual", message: t('adminDashboard.usernameTaken') });
            setIsLoading(false);
            return;
        }

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, values.password);
            const newUser = userCredential.user;

            const newUserDocData: Omit<User, 'id'> = {
                username: username,
                email: email,
                role: 'Admin',
                warehouse: '',
            };
            
            const usernameLookupData = { email: email, uid: newUser.uid };
            const metadataDocData = { adminExists: true, seedDataImported: false };
            
            const batch = writeBatch(firestore);
            const userDocRef = doc(firestore, 'users', newUser.uid);
            const usernameDocRef = doc(firestore, 'usernames', username);
            const metadataDocRef = doc(firestore, 'metadata', 'user_setup');

            batch.set(userDocRef, newUserDocData);
            batch.set(usernameDocRef, usernameLookupData);
            batch.set(metadataDocRef, metadataDocData);

            await batch.commit();

            // Create session and redirect
            const sessionUser: User = { id: newUser.uid, ...newUserDocData };
            await createSessionAction(sessionUser);
            
            toast({ title: t('login.accountCreated'), description: "Welcome to your new inventory system!" });
            router.push('/');
            router.refresh();

        } catch (error: any) {
            if (error.code === 'auth/email-already-in-use') {
                setFormError(t('login.emailInUse'));
                 form.setError("email", { type: "manual", message: t('login.emailInUse')});
            } else if (error.code === 'auth/weak-password') {
                setFormError(t('login.weakPassword'));
                form.setError("password", { type: "manual", message: t('login.weakPassword')});
            }
             else {
                setFormError(error.message);
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="username" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('login.usernameSetupLabel')}</FormLabel>
                        <FormControl><Input placeholder={t('login.usernamePlaceholder')} {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t('login.emailLabel')}</FormLabel>
                        <FormControl><Input type="email" placeholder={t('login.emailPlaceholder')} {...field} /></FormControl>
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
               
                {formError && (
                    <Alert variant="destructive"><AlertDescription>{formError}</AlertDescription></Alert>
                )}

                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t('login.createAdminAccount')}
                </Button>
            </form>
        </Form>
    );
}
