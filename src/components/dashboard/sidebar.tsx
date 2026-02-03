'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '../ui/button';
import { ItemFormDialog } from '../inventory/item-form';
import { useLanguage } from '@/context/language-provider';
import React from 'react';
import type { Unit, InventoryItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';

interface DashboardSidebarProps {
  warehouseName: string;
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
}

export function DashboardSidebar({ warehouseName, warehouseId, userRole }: DashboardSidebarProps) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const unitsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'units');
  }, [firestore, user]);
  
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
  }, [firestore, warehouseName, user]);
    
  const { data: unitsData } = useCollection<Unit>(unitsQuery);
  const { data: allItemsData } = useCollection<InventoryItem>(inventoryQuery);

  const units = unitsData || [];
  const allItems = allItemsData || [];
  
  const warehouseUrl = `/warehouse/${warehouseId}`;

  const navLinks = [
    { href: `${warehouseUrl}/statistics`, label: t('sidebar.statistics'), role: 'Admin' },
    { href: warehouseUrl, label: t('warehouse.headerTitle')},
    { href: `${warehouseUrl}/reports`, label: t('sidebar.reports') },
    { href: `${warehouseUrl}/history`, label: t('sidebar.history') },
    { href: `${warehouseUrl}/inventory-count`, label: t('sidebar.inventoryCount'), role: 'Admin' },
    { href: `${warehouseUrl}/delivery-note`, label: t('sidebar.addDeliveryNote') },
    { href: `${warehouseUrl}/purchase-order`, label: t('sidebar.addPurchaseOrder') },
    { href: `${warehouseUrl}/search-delivery-notes`, label: t('sidebar.searchDeliveryNote'), role: 'Admin' },
    { href: `${warehouseUrl}/search-purchase-orders`, label: t('sidebar.searchPurchaseOrder'), role: 'Admin' },
  ];
  
  return (
    <aside className="hidden border-r bg-background sm:flex sm:flex-col w-64 p-4">
        <div className="mb-4">
            <h2 className="text-xl font-bold">{warehouseName}</h2>
        </div>
        
        <ItemFormDialog warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={units} allItems={allItems}>
            <Button className="w-full mb-4">{t('sidebar.addItem')}</Button>
        </ItemFormDialog>

        <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
                (link.role && link.role !== userRole) ? null : (
                <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                        'px-3 py-2 text-sm font-medium rounded-md hover:bg-accent hover:text-accent-foreground',
                        pathname === link.href ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
                    )}
                >
                    {link.label}
                </Link>
                )
            ))}
        </nav>

        {userRole === 'Admin' && (
        <div className="mt-auto">
            <Link
                href="/"
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
                <ArrowLeft className="h-4 w-4" />
                {t('warehouse.backToAdmin')}
            </Link>
        </div>
        )}
    </aside>
  );
}
