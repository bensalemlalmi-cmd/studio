'use client';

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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stores.map(store => (
                        <a
                            key={store.id}
                            href={`/warehouse/${store.store_name.toLowerCase().replace(/ /g, '-')}`}
                            className="block p-4 border rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors no-underline"
                        >
                           <div className="flex items-center gap-3">
                                <div className="p-2 bg-primary/10 rounded-md">
                                    <Building className="h-5 w-5 text-primary" />
                                </div>
                                <span className="font-semibold text-card-foreground">{store.store_name}</span>
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">Accéder au magasin</p>
                        </a>
                    ))}
                    {stores.length === 0 && (
                        <p className="text-sm text-muted-foreground col-span-full">Aucun entrepôt trouvé.</p>
                    )}
                </div>
            </div>
        </main>
        </div>
    )
}
