'use client';

import { useEffect, useRef, useState, useActionState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import type { Store, User } from '@/lib/types';
import { addUserAction, editUserAction } from '@/app/actions';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';

export function UserForm({ stores, user, onFinished }: { stores: Store[], user?: User, onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const router = useRouter();
    const action = user ? editUserAction : addUserAction;
    const [state, formAction] = useActionState(action, undefined);
    const formRef = useRef<HTMLFormElement>(null);
    const [selectedRole, setSelectedRole] = useState(user?.role || '');
    const [selectedWarehouse, setSelectedWarehouse] = useState(user?.warehouse || '');

    useEffect(() => {
        if (state?.success) {
            toast({ title: t('adminDashboard.success'), description: state.message });
            router.refresh();
            onFinished();
        } else if (state?.message && !state.errors) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
        }
    }, [state, toast, t, onFinished, router]);

    return (
        <form action={formAction} ref={formRef} className="space-y-4">
            {user && <input type="hidden" name="userId" value={user.id} />}
             <input type="hidden" name="role" value={selectedRole} />
            <div className="space-y-2">
                <label htmlFor="username">{t('login.usernameLabel')}</label>
                <Input id="username" name="username" defaultValue={user?.username || ''} required />
                {state?.errors?.username && <p className="text-sm text-destructive">{state.errors.username[0]}</p>}
            </div>
            <div className="space-y-2">
                <label htmlFor="password">{t('login.passwordLabel')} {user && `(${t('adminDashboard.passwordOptional')})`}</label>
                <Input id="password" name="password" type="password" placeholder={user ? t('adminDashboard.passwordPlaceholder') : '••••••••'} required={!user} />
                {state?.errors?.password && <p className="text-sm text-destructive">{state.errors.password[0]}</p>}
            </div>
            <div className="space-y-2">
                <label htmlFor="role">{t('adminDashboard.role')}</label>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger id="role"><SelectValue placeholder={t('adminDashboard.selectRole')} /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Admin">{t('adminDashboard.admin')}</SelectItem>
                        <SelectItem value="Employé">{t('adminDashboard.employee')}</SelectItem>
                    </SelectContent>
                </Select>
                 {state?.errors?.role && <p className="text-sm text-destructive">{state.errors.role[0]}</p>}
            </div>
            {selectedRole === 'Employé' && (
                <div className="space-y-2">
                    <input type="hidden" name="warehouse" value={selectedWarehouse} />
                    <label htmlFor="warehouse">{t('adminDashboard.assignWarehouse')}</label>
                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                        <SelectTrigger id="warehouse"><SelectValue placeholder={t('adminDashboard.selectWarehouse')} /></SelectTrigger>
                        <SelectContent>
                            {stores.map(store => (
                                <SelectItem key={store.id} value={store.store_name}>{store.store_name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {state?.errors?.warehouse && <p className="text-sm text-destructive">{state.errors.warehouse[0]}</p>}
                </div>
            )}
             <DialogFooter>
                <Button type="submit">{user ? t('itemForm.saveChanges') : t('adminDashboard.add')}</Button>
            </DialogFooter>
        </form>
    )
}
