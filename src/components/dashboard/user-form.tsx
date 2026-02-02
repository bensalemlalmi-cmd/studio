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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const userFormSchema = z.object({
  username: z.string().min(1, 'Username is required'),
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

type UserFormValues = z.infer<typeof userFormSchema>;

export function UserForm({ stores, user, onFinished }: { stores: Store[], user: User, onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    
    const form = useForm<UserFormValues>({
        resolver: zodResolver(userFormSchema),
        defaultValues: {
            username: user.username || '',
            role: user.role || 'Employé',
            warehouse: user.warehouse || '',
        },
    });
    
    const selectedRole = form.watch('role');

    const onSubmit = (data: UserFormValues) => {
        const userRef = doc(firestore, 'users', user.id);
        
        const dataToUpdate = {
            username: data.username,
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
                <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t('login.usernameLabel')}</FormLabel>
                            <FormControl>
                                <Input {...field} required />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                 
                <div className="space-y-2">
                    <FormLabel>{t('login.passwordLabel')}</FormLabel>
                    <Input id="password" name="password" type="password" placeholder="********" disabled />
                    <p className="text-sm text-muted-foreground">User passwords cannot be changed from this panel.</p>
                </div>
                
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
