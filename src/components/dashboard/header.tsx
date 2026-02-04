'use client';

import type { User, Unit, InventoryItem } from '@/lib/types';
import { UserNav } from '@/components/dashboard/user-nav';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
    LayoutGrid,
    BarChart3,
    FileText,
    History,
    ClipboardList,
    Truck,
    ShoppingCart,
    FileSearch,
    PanelLeft,
    ArrowLeft,
    PlusCircle
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LanguageSwitcher } from '../language-switcher';
import { useLanguage } from '@/context/language-provider';
import React from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { ItemFormDialog } from '../inventory/item-form';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';


export function DashboardHeader({ user, storeName, warehouseId }: { user: Omit<User, 'password'>, storeName: string, warehouseId: string }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const warehouseUrl = `/warehouse/${warehouseId}`;
  
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  
  const unitsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'units');
  }, [firestore, authUser]);
  
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', storeName));
  }, [firestore, storeName, authUser]);
    
  const { data: unitsData } = useCollection<Unit>(unitsQuery);
  const { data: allItemsData } = useCollection<InventoryItem>(inventoryQuery);

  const units = unitsData || [];
  const allItems = allItemsData || [];

  const navLinks = [
    { href: warehouseUrl, label: t('warehouse.headerTitle'), icon: <LayoutGrid className="h-5 w-5" /> },
    { href: `${warehouseUrl}/statistics`, label: t('sidebar.statistics'), role: 'Admin', icon: <BarChart3 className="h-5 w-5" /> },
    { href: `${warehouseUrl}/reports`, label: t('sidebar.reports'), icon: <FileText className="h-5 w-5" /> },
    { href: `${warehouseUrl}/history`, label: t('sidebar.history'), icon: <History className="h-5 w-5" /> },
    { href: `${warehouseUrl}/inventory-count`, label: t('sidebar.inventoryCount'), role: 'Admin', icon: <ClipboardList className="h-5 w-5" /> },
    { href: `${warehouseUrl}/delivery-note`, label: t('sidebar.addDeliveryNote'), icon: <Truck className="h-5 w-5" /> },
    { href: `${warehouseUrl}/purchase-order`, label: t('sidebar.addPurchaseOrder'), icon: <ShoppingCart className="h-5 w-5" /> },
    { href: `${warehouseUrl}/search-delivery-notes`, label: t('sidebar.searchDeliveryNote'), role: 'Admin', icon: <FileSearch className="h-4 w-4" /> },
    { href: `${warehouseUrl}/search-purchase-orders`, label: t('sidebar.searchPurchaseOrder'), role: 'Admin', icon: <FileSearch className="h-4 w-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-auto flex-col items-stretch gap-2 border-b bg-background px-4 sm:px-6">
       <div className="flex h-14 items-center gap-4">
            <Sheet>
                <SheetTrigger asChild>
                <Button size="icon" variant="outline" className="sm:hidden">
                    <PanelLeft className="h-5 w-5" />
                    <span className="sr-only">Toggle Menu</span>
                </Button>
                </SheetTrigger>
                <SheetContent side="left" className="sm:max-w-xs">
                <div className="p-4 border-b">
                    <Link href={warehouseUrl} className="font-bold text-lg">
                        {storeName}
                    </Link>
                </div>
                <nav className="grid gap-2 p-4">
                    {navLinks.map((link) => (
                        (link.role && link.role !== user.role) ? null : (
                        <Link
                            key={link.href}
                            href={link.href}
                            passHref
                        >
                            <Button
                                variant={pathname === link.href ? 'secondary' : 'ghost'}
                                className="w-full justify-start gap-2"
                            >
                                {React.cloneElement(link.icon, { className: "h-4 w-4"})}
                                {link.label}
                            </Button>
                        </Link>
                        )
                    ))}

                    {user.role === 'Admin' && (
                        <>
                        <div className="my-2 border-t -mx-4" />
                        <Link href="/" className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                            <ArrowLeft className="h-4 w-4" />
                            {t('warehouse.backToAdmin')}
                        </Link>
                        </>
                    )}
                </nav>
                </SheetContent>
            </Sheet>
            <div className="flex-1">
                <h1 className="text-xl font-semibold">{storeName}</h1>
            </div>
            <div className="ml-auto flex items-center gap-4">
                <LanguageSwitcher />
                <ItemFormDialog warehouseName={storeName} warehouseId={warehouseId} userRole={user.role} units={units} allItems={allItems}>
                    <Button className="items-center gap-2 hidden sm:flex">
                        <PlusCircle className="h-4 w-4" />
                        {t('warehouse.addItem')}
                    </Button>
                </ItemFormDialog>
                <UserNav user={user} />
            </div>
       </div>
       <nav className="hidden sm:flex items-center justify-center pb-2">
            <TooltipProvider>
                <div className="flex items-center gap-1 rounded-md bg-muted p-1">
                    {navLinks.map(link => (
                        (!link.role || link.role === user.role) && (
                            <Tooltip key={link.href}>
                                <TooltipTrigger asChild>
                                    <Link href={link.href} passHref>
                                        <Button
                                            variant={pathname === link.href ? 'default' : 'ghost'}
                                            size="icon"
                                            className={cn("h-9 w-9", pathname === link.href && 'shadow-sm bg-primary text-primary-foreground')}
                                        >
                                            {link.icon}
                                            <span className="sr-only">{link.label}</span>
                                        </Button>
                                    </Link>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">
                                    <p>{link.label}</p>
                                </TooltipContent>
                            </Tooltip>
                        )
                    ))}
                     {user.role === 'Admin' && (
                        <>
                        <div className="h-6 w-px bg-border mx-1" />
                         <Tooltip>
                            <TooltipTrigger asChild>
                                <Link href="/" passHref>
                                    <Button
                                        variant='ghost'
                                        size="icon"
                                        className="h-9 w-9"
                                    >
                                        <ArrowLeft className="h-5 w-5" />
                                        <span className="sr-only">{t('warehouse.backToAdmin')}</span>
                                    </Button>
                                </Link>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                <p>{t('warehouse.backToAdmin')}</p>
                            </TooltipContent>
                        </Tooltip>
                        </>
                     )}
                </div>
            </TooltipProvider>
       </nav>
    </header>
  );
}
