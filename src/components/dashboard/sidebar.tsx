'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Building, History, FilePieChart, FileText, ArrowLeft, PlusCircle, ShoppingCart, FileSearch, BarChart3, FileScan } from 'lucide-react';
import { Button } from '../ui/button';
import { ItemFormDialog } from '../inventory/item-form';
import { useLanguage } from '@/context/language-provider';
import React, { useEffect, useState } from 'react';
import type { Unit, InventoryItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useAuth, useFirestore } from '@/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

interface DashboardSidebarProps {
  warehouseName: string;
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
}

export function DashboardSidebar({ warehouseName, warehouseId, userRole }: DashboardSidebarProps) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const firestore = useFirestore();
  const auth = useAuth();
  
  const [units, setUnits] = useState<Unit[]>([]);
  const [allItems, setAllItems] = useState<InventoryItem[]>([]);

  useEffect(() => {
    if (!auth || !firestore) return;

    const authUnsubscribe = auth.onAuthStateChanged(user => {
      if (user) {
        const unitsUnsubscribe = onSnapshot(collection(firestore, 'units'), (snapshot) => {
          setUnits(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Unit[]);
        });

        const inventoryQuery = query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
        const inventoryUnsubscribe = onSnapshot(inventoryQuery, (snapshot) => {
          setAllItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as InventoryItem[]);
        });

        return () => {
          unitsUnsubscribe();
          inventoryUnsubscribe();
        };
      } else {
        setUnits([]);
        setAllItems([]);
      }
    });

    return () => authUnsubscribe();
  }, [auth, firestore, warehouseName]);

  const warehouseUrl = `/warehouse/${warehouseId}`;
  const statisticsUrl = `${warehouseUrl}/statistics`;
  const reportsUrl = `${warehouseUrl}/reports`;
  const historyUrl = `${warehouseUrl}/history`;
  const deliveryNoteUrl = `${warehouseUrl}/delivery-note`;
  const purchaseOrderUrl = `${warehouseUrl}/purchase-order`;
  const searchDeliveryNoteUrl = `${warehouseUrl}/search-delivery-notes`;
  const searchPurchaseOrderUrl = `${warehouseUrl}/search-purchase-orders`;
  const inventoryCountUrl = `${warehouseUrl}/inventory-count`;

  const navLinks = [
    { href: statisticsUrl, icon: BarChart3, label: t('sidebar.statistics'), role: 'Admin' },
    { href: reportsUrl, icon: FilePieChart, label: t('sidebar.reports') },
    { href: historyUrl, icon: History, label: t('sidebar.history') },
    { href: inventoryCountUrl, icon: FileScan, label: t('sidebar.inventoryCount'), role: 'Admin' },
    { href: deliveryNoteUrl, icon: FileText, label: t('sidebar.addDeliveryNote') },
    { href: purchaseOrderUrl, icon: ShoppingCart, label: t('sidebar.addPurchaseOrder') },
    { href: searchDeliveryNoteUrl, icon: FileSearch, label: t('sidebar.searchDeliveryNote'), role: 'Admin' },
    { href: searchPurchaseOrderUrl, icon: FileSearch, label: t('sidebar.searchPurchaseOrder'), role: 'Admin' },
  ];
  
  return (
    <aside className="hidden border-r bg-background sm:flex sm:flex-col">
        <TooltipProvider>
          <nav className="flex flex-col items-center gap-4 px-2 py-4">
            <Link
              href={warehouseUrl}
              className="group flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground md:h-8 md:w-8 md:text-base"
            >
              <Building className="h-4 w-4 transition-all group-hover:scale-110" />
              <span className="sr-only">DTP Inventory</span>
            </Link>
            <Tooltip>
              <TooltipTrigger asChild>
                <ItemFormDialog warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={units} allItems={allItems}>
                  <Button variant="outline" size="icon" className="h-9 w-9 bg-accent text-accent-foreground hover:bg-accent/90 hover:text-accent-foreground">
                    <PlusCircle className="h-5 w-5" />
                    <span className="sr-only">{t('sidebar.addItem')}</span>
                  </Button>
                </ItemFormDialog>
              </TooltipTrigger>
              <TooltipContent side="right">{t('sidebar.addItem')}</TooltipContent>
            </Tooltip>
            {navLinks.map((link) => (
                (link.role && link.role !== userRole) ? null : (
                <Tooltip key={link.href}>
                    <TooltipTrigger asChild>
                        <Link
                            href={link.href}
                            className={cn(
                                'flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:text-foreground md:h-8 md:w-8',
                                pathname === link.href ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
                            )}
                        >
                            <link.icon className="h-5 w-5" />
                            <span className="sr-only">{link.label}</span>
                        </Link>
                    </TooltipTrigger>
                    <TooltipContent side="right">{link.label}</TooltipContent>
                </Tooltip>
                )
            ))}
          </nav>
          {userRole === 'Admin' && (
            <div className="mt-auto">
              <nav className="flex flex-col items-center gap-4 px-2 py-4">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href="/"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground md:h-8 md:w-8"
                    >
                      <ArrowLeft className="h-5 w-5" />
                      <span className="sr-only">{t('warehouse.backToAdmin')}</span>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">{t('warehouse.backToAdmin')}</TooltipContent>
                </Tooltip>
              </nav>
            </div>
          )}
        </TooltipProvider>
    </aside>
  );
}
