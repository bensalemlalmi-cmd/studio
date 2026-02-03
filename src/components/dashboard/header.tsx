'use client';

import type { User } from '@/lib/types';
import { UserNav } from '@/components/dashboard/user-nav';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { PanelLeft, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { LanguageSwitcher } from '../language-switcher';
import { useLanguage } from '@/context/language-provider';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import React from 'react';

export function DashboardHeader({ user, storeName }: { user: Omit<User, 'password'>, storeName: string }) {
  const { t } = useLanguage();
  const pathname = usePathname();

  const warehouseUrl = `/warehouse/${storeName.toLowerCase().replace(/ /g, '-')}`;
  const navLinks = [
    { href: `${warehouseUrl}/statistics`, label: t('sidebar.statistics'), role: 'Admin' },
    { href: `${warehouseUrl}/reports`, label: t('sidebar.reports') },
    { href: `${warehouseUrl}/history`, label: t('sidebar.history') },
    { href: `${warehouseUrl}/inventory-count`, label: t('sidebar.inventoryCount'), role: 'Admin' },
    { href: `${warehouseUrl}/delivery-note`, label: t('sidebar.addDeliveryNote') },
    { href: `${warehouseUrl}/purchase-order`, label: t('sidebar.addPurchaseOrder') },
    { href: `${warehouseUrl}/search-delivery-notes`, label: t('sidebar.searchDeliveryNote'), role: 'Admin' },
    { href: `${warehouseUrl}/search-purchase-orders`, label: t('sidebar.searchPurchaseOrder'), role: 'Admin' },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
       <Sheet>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="sm:hidden">
                <PanelLeft className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="sm:max-w-xs">
              <nav className="grid gap-4 text-lg font-medium pt-6">
                 <Link href={warehouseUrl} className="font-bold text-lg">
                    {storeName}
                </Link>
                {navLinks.map((link) => (
                    (link.role && link.role !== user.role) ? null : (
                    <Link
                        key={link.href}
                        href={link.href}
                        className={cn(
                            'block px-2.5 py-1.5 rounded-md hover:bg-muted',
                            pathname === link.href ? 'bg-muted font-semibold' : 'text-muted-foreground'
                        )}
                    >
                        {link.label}
                    </Link>
                    )
                ))}
                {user.role === 'Admin' && (
                    <Link href="/" className="flex items-center gap-2 px-2.5 text-muted-foreground hover:text-foreground">
                        <ArrowLeft className="h-4 w-4" />
                        {t('warehouse.backToAdmin')}
                    </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
      <div className="flex-1">
        <h1 className="text-xl font-semibold">{storeName}</h1>
      </div>
      <div className="ml-auto flex items-center gap-4">
        <LanguageSwitcher />
        <UserNav user={user} />
      </div>
    </header>
  );
}
