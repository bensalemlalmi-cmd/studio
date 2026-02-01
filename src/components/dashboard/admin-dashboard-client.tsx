'use client';

import Link from 'next/link';
import { Building } from 'lucide-react';
import { UserNav } from '@/components/dashboard/user-nav';
import type { Store, User } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { LanguageSwitcher } from '../language-switcher';

interface AdminDashboardClientProps {
    sessionUser: Omit<User, 'password'>;
    stores: Store[];
    users: User[];
}

export function AdminDashboardClient({ sessionUser, stores, users }: AdminDashboardClientProps) {
    const { t } = useLanguage();
    
    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <div className="flex items-center gap-2">
            <Building className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">DTP Inventory Manager</h1>
            </div>
            <div className="ml-auto flex items-center gap-4">
                <LanguageSwitcher />
                <UserNav user={sessionUser} />
            </div>
        </header>
        <main className="flex-1 p-4 sm:px-6 sm:py-0">
            <div className="mb-8">
                <h2 className="text-2xl font-bold tracking-tight">{t('adminDashboard.title')}</h2>
                <p className="text-muted-foreground">{t('adminDashboard.description')}</p>
            </div>

            <div className="border bg-card text-card-foreground shadow-sm rounded-lg p-6">
                <h3 className="font-semibold mb-4">{t('adminDashboard.manageWarehouses')}</h3>
                <div className="flex flex-col items-start gap-4">
                    {stores.map(store => (
                        <Link
                            key={store.id}
                            href={`/warehouse/${store.store_name.toLowerCase().replace(/ /g, '-')}`}
                            className="text-primary underline-offset-4 hover:underline"
                            prefetch={false}
                        >
                            Accéder à {store.store_name}
                        </Link>
                    ))}
                    {stores.length === 0 && (
                        <p className="text-sm text-muted-foreground">Aucun entrepôt trouvé.</p>
                    )}
                </div>
            </div>
        </main>
        </div>
    )
}
