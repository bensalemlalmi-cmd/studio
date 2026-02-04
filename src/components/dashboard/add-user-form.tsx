'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import type { Store } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { addUserAction } from '@/app/actions';

export function AddUserForm({ stores, onFinished }: { stores: Store[], onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [state, formAction, isPending] = useActionState(addUserAction, undefined);
    const formRef = useRef<HTMLFormElement>(null);
    const [selectedRole, setSelectedRole] = useState('Employé');

    useEffect(() => {
        if (state?.success) {
            toast({ title: t('adminDashboard.success'), description: "User created successfully." });
            formRef.current?.reset();
            onFinished();
        } else if (state?.success === false && state.message) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
        }
    }, [state, t, toast, onFinished]);

    return (
        <form action={formAction} ref={formRef} className="space-y-4 py-4">
            <div className="space-y-2">
                <Label htmlFor="username">{t('adminDashboard.username')}</Label>
                <Input
                    id="username"
                    name="username"
                    placeholder={t('login.usernamePlaceholder')}
                    required
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">{t('login.passwordLabel')}</Label>
                <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="role">{t('adminDashboard.role')}</Label>
                <Select
                    name="role"
                    value={selectedRole}
                    onValueChange={setSelectedRole}
                    required
                >
                    <SelectTrigger id="role">
                        <SelectValue placeholder={t('adminDashboard.selectRole')} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Admin">{t('adminDashboard.admin')}</SelectItem>
                        <SelectItem value="Employé">{t('adminDashboard.employee')}</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            {selectedRole === 'Employé' && (
                <div className="space-y-2">
                    <Label htmlFor="warehouse">{t('adminDashboard.assignWarehouse')}</Label>
                    <Select name="warehouse" required>
                        <SelectTrigger id="warehouse">
                            <SelectValue placeholder={t('adminDashboard.selectWarehouse')} />
                        </SelectTrigger>
                        <SelectContent>
                            {stores.map(store => (
                                <SelectItem key={store.id} value={store.storeName}>{store.storeName}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
            <DialogFooter>
                <Button type="submit" disabled={isPending}>
                    {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {t('adminDashboard.addNewUser')}
                </Button>
            </DialogFooter>
        </form>
    );
}
