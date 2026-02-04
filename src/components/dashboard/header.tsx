'use client';

import type { User, Unit, InventoryItem } from '@/lib/types';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutGrid,
    BarChart3,
    FileText,
    History,
    ClipboardList,
    Truck,
    ShoppingCart,
    FileSearch,
    ArrowLeft,
    PlusCircle
} from 'lucide-react';
import { UserNav } from '@/components/dashboard/user-nav';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { LanguageSwitcher } from '../language-switcher';
import { ItemFormDialog } from '../inventory/item-form';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useLanguage } from '@/context/language-provider';
import { cn } from '@/lib/utils';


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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
        {/* Left Side: Store Name */}
        <div className="flex-1 flex justify-start">
            <Link href={warehouseUrl} className="flex items-center gap-2 font-semibold">
                 <div className="p-2 bg-primary/10 rounded-full">
                    <Truck className="h-5 w-5 text-primary" />
                </div>
                <span className="hidden sm:inline">{storeName}</span>
            </Link>
        </div>
        
        {/* Center: Navigation Icons */}
        <div className="flex-none">
            <TooltipProvider>
                <div className="flex items-center justify-center gap-1 rounded-full bg-muted/40 p-1">
                {navLinks.map(link => (
                    (!link.role || link.role === user.role) && (
                    <Tooltip key={link.href}>
                        <TooltipTrigger asChild>
                        <Link href={link.href} passHref>
                            <Button
                            variant={pathname === link.href ? 'secondary' : 'ghost'}
                            size="icon"
                            className={cn("h-10 w-10 rounded-full", {
                                'bg-primary text-primary-foreground hover:bg-primary/90': pathname === link.href
                            })}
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
                            <Button variant='ghost' size="icon" className="h-10 w-10 rounded-full">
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
        </div>

        {/* Right Side: Actions & User Menu */}
        <div className="flex-1 flex items-center justify-end gap-2 sm:gap-4">
            <ItemFormDialog warehouseName={storeName} warehouseId={warehouseId} userRole={user.role} units={units} allItems={allItems}>
                <Button>
                    <PlusCircle className="h-4 w-4 mr-0 sm:mr-2" />
                    <span className="hidden sm:inline">{t('warehouse.addItem')}</span>
                </Button>
            </ItemFormDialog>
            <LanguageSwitcher />
            <UserNav user={user} />
        </div>
    </header>
  );
}
