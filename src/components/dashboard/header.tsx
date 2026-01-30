'use client';

import type { User } from '@/lib/types';
import { UserNav } from '@/components/dashboard/user-nav';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { PanelLeft, Building, FileText, ArrowLeft, ShoppingCart, FileSearch, History, FilePieChart, BarChart3 } from 'lucide-react';
import Link from 'next/link';
import { LanguageSwitcher } from '../language-switcher';
import { useLanguage } from '@/context/language-provider';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export function DashboardHeader({ user, storeName }: { user: Omit<User, 'password'>, storeName: string }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const warehouseUrl = `/warehouse/${storeName.toLowerCase().replace(/ /g, '-')}`;
  const statisticsUrl = `${warehouseUrl}/statistics`;
  const reportsUrl = `${warehouseUrl}/reports`;
  const historyUrl = `${warehouseUrl}/history`;
  const deliveryNoteUrl = `${warehouseUrl}/delivery-note`;
  const purchaseOrderUrl = `${warehouseUrl}/purchase-order`;
  const searchDeliveryNoteUrl = `${warehouseUrl}/search-delivery-notes`;
  const searchPurchaseOrderUrl = `${warehouseUrl}/search-purchase-orders`;

  const navLinks = [
    { href: statisticsUrl, icon: BarChart3, label: t('sidebar.statistics'), current: pathname === statisticsUrl, adminOnly: true },
    { href: reportsUrl, icon: FilePieChart, label: t('sidebar.reports'), current: pathname === reportsUrl, adminOnly: false },
    { href: historyUrl, icon: History, label: t('sidebar.history'), current: pathname === historyUrl, adminOnly: false },
    { href: deliveryNoteUrl, icon: FileText, label: t('sidebar.addDeliveryNote'), current: pathname === deliveryNoteUrl, adminOnly: false },
    { href: purchaseOrderUrl, icon: ShoppingCart, label: t('sidebar.addPurchaseOrder'), current: pathname === purchaseOrderUrl, adminOnly: false },
    { href: searchDeliveryNoteUrl, icon: FileSearch, label: t('sidebar.searchDeliveryNote'), current: pathname === searchDeliveryNoteUrl, adminOnly: true },
    { href: searchPurchaseOrderUrl, icon: FileSearch, label: t('sidebar.searchPurchaseOrder'), current: pathname === searchPurchaseOrderUrl, adminOnly: true },
  ];

  const visibleNavLinks = navLinks.filter(link => !link.adminOnly || user.role === 'Admin');

  if (!isClient) {
    return (
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
        <Skeleton className="h-8 w-8 sm:hidden" />
        <div className="flex-1">
          <Skeleton className="h-6 w-32" />
        </div>
        <div className="ml-auto flex items-center gap-4">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
      </header>
    );
  }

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
              <SheetHeader>
                <SheetTitle className="sr-only">Main Menu</SheetTitle>
              </SheetHeader>
              <nav className="grid gap-6 text-lg font-medium pt-6">
                <Link
                  href={warehouseUrl}
                  className="group flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:text-base"
                >
                  <Building className="h-5 w-5 transition-all group-hover:scale-110" />
                  <span className="sr-only">DTP Inventory</span>
                </Link>
                {visibleNavLinks.map((link) => (
                    <Link
                        key={link.label}
                        href={link.href}
                        className={`flex items-center gap-4 px-2.5 ${link.current ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        <link.icon className="h-5 w-5" />
                        {link.label}
                    </Link>
                ))}
                {user.role === 'Admin' && (
                    <Link href="/" className="flex items-center gap-4 px-2.5 text-muted-foreground hover:text-foreground">
                        <ArrowLeft className="h-5 w-5" />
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
