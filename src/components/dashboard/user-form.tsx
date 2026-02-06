'use client';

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
import { useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Label } from '../ui/label';

const userFormSchema = z.object({
  role: z.string().min(1, 'Role is required'),
  warehouse: z.string().optional(),
  password: z.string().optional(),
}).refine(data => {
    if (data.role === 'Employé' && !data.warehouse) {
        return false;
    }
    return true;
}, {
    message: "Warehouse is required for role 'Employé'",
    path: ['warehouse'],
}).refine(data => {
    if (data.password && data.password.length > 0 && data.password.length < 6) {
        return false;
    }
    return true;
}, {
    message: "Password must be at least 6 characters",
    path: ['password'],
});

type UserFormValues = z.infer<typeof userFormSchema>;

export function UserForm({ stores, user, onFinished }: { stores: Store[], user: User, onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    
    const form = useForm<UserFormValues>({
        resolver: zodResolver(userFormSchema),
        defaultValues: {
            role: user.role || 'Employé',
            warehouse: user.warehouse || '',
            password: '',
        },
    });
    
    const selectedRole = form.watch('role');

    const onSubmit = (data: UserFormValues) => {
        if (data.password && data.password.length > 0) {
            toast({
                variant: "destructive",
                title: t('adminDashboard.featureUnavailableTitle'),
                description: t('adminDashboard.passwordChangeDisabled'),
            });
            // Do not call onFinished() so the dialog stays open for the user to clear the password field
            return;
        }

        if (!firestore) return;
        const userRef = doc(firestore, 'users', user.id);
        
        // Only role and warehouse can be updated. Email and username are read-only.
        const dataToUpdate = {
            role: data.role,
            warehouse: data.role === 'Employé' ? data.warehouse : '',
        };

        updateDocumentNonBlocking(userRef, dataToUpdate);

        toast({ title: t('adminDashboard.success'), description: "User update initiated." });
        onFinished();
    };
    
    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>{t('login.usernameSetupLabel')}</Label>
                        <Input value={user.username} readOnly disabled />
                    </div>
                     <div className="space-y-2">
                        <Label>{t('login.emailLabel')}</Label>
                        <Input value={user.email} readOnly disabled />
                    </div>
                </div>
                
                 <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('adminDashboard.newPassword')}</FormLabel>
                            <FormControl>
                                <Input type="password" placeholder="********" {...field} />
                            </FormControl>
                             <FormDescription>
                                {t('adminDashboard.passwordResetDesc')}
                            </FormDescription>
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
                                    <SelectTrigger id="role"><SelectValue placeholder={t('adminDashboard.selectRole')} /></SelectTrigger>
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
                        )}
                    />
                )}

                 <DialogFooter>
                    <Button type="submit">{t('itemForm.saveChanges')}</Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
