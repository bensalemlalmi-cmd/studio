'use client';

import { useState } from 'react';
import { useAuth } from '@/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle } from 'lucide-react';

const forgotPasswordSchema = z.object({
    email: z.string().email('Invalid email address'),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
    const { t } = useLanguage();
    const auth = useAuth();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const form = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: {
            email: '',
        },
    });

    const onSubmit = async (values: ForgotPasswordFormValues) => {
        if (!auth) {
            setError('Firebase not available.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setSuccess(false);

        try {
            await sendPasswordResetEmail(auth, values.email);
            setSuccess(true);
            toast({
                title: t('login.resetLinkSentTitle'),
                description: t('login.resetLinkSentDesc'),
            });
        } catch (error: any) {
            if (error.code === 'auth/user-not-found') {
                setError(t('login.emailNotFound'));
            } else {
                setError(error.message);
            }
        } finally {
            setIsLoading(false);
        }
    };

    if (success) {
        return (
            <Alert variant="default" className="border-green-500/50 text-green-700 [&>svg]:text-green-700">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                   {t('login.resetLinkSentDesc')}
                </AlertDescription>
            </Alert>
        )
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('login.emailLabel')}</FormLabel>
                            <FormControl>
                                <Input type="email" placeholder={t('login.emailPlaceholder')} {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
                
                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t('login.sendResetLink')}
                </Button>
            </form>
        </Form>
    );
}
