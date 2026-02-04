'use client';

import { useTransition, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import type { Store } from '@/lib/types';
import { addUserAction } from '@/app/actions';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';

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

export function AddUserForm({ stores, onFinished }: { stores: Store[], onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();
    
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

    const processSubmit = (data: AddUserFormValues) => {
        const formData = new FormData();
        (Object.keys(data) as Array<keyof AddUserFormValues>).forEach((key) => {
            const value = data[key];
            if (value !== undefined && value !== null) {
                formData.append(key, String(value));
            }
        });

        startTransition(() => {
            addUserAction(null, formData).then(state => {
                if (!state) return;

                if (state.success) {
                    toast({ title: t('adminDashboard.success'), description: state.message });
                    form.reset();
                    onFinished();
                } else if (state.errors) {
                    Object.entries(state.errors).forEach(([field, messages]) => {
                        form.setError(field as keyof AddUserFormValues, {
                            type: 'server',
                            message: (messages as string[])[0]
                        });
                    });
                } else if (state.message) {
                    toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
                }
            });
        });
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
