'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Building, History, FilePieChart, FileText, ArrowLeft, PlusCircle, ShoppingCart, FileSearch, BarChart3 } from 'lucide-react';
import { Button } from '../ui/button';
import { ItemFormDialog } from '../inventory/item-form';
import { useLanguage } from '@/context/language-provider';
import React, { useState, useEffect } from 'react';
import type { Unit, InventoryItem } from '@/lib/types';

interface DashboardSidebarProps {
  warehouseName: string;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
  allItems: InventoryItem[];
}

export function DashboardSidebar({ warehouseName, userRole, units, allItems }: DashboardSidebarProps) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const warehouseUrl = `/warehouse/${warehouseName.toLowerCase().replace(/ /g, '-')}`;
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

  const visibleNavLinks = navLinks.filter(link => !link.adminOnly || userRole === 'Admin');
  
  return (
    <aside className="hidden border-r bg-background sm:flex sm:flex-col">
       {isClient ? (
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
                <ItemFormDialog warehouseName={warehouseName} userRole={userRole} units={units} allItems={allItems}>
                  <Button variant="outline" size="icon" className="h-9 w-9 bg-accent text-accent-foreground hover:bg-accent/90 hover:text-accent-foreground">
                    <PlusCircle className="h-5 w-5" />
                    <span className="sr-only">{t('sidebar.addItem')}</span>
                  </Button>
                </ItemFormDialog>
              </TooltipTrigger>
              <TooltipContent side="right">{t('sidebar.addItem')}</TooltipContent>
            </Tooltip>
            {visibleNavLinks.map((link) => (
                <Tooltip key={link.label}>
                    <TooltipTrigger asChild>
                        <Link
                            href={link.href}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:text-foreground md:h-8 md:w-8 ${
                                link.current ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
                            }`}
                        >
                            <link.icon className="h-5 w-5" />
                            <span className="sr-only">{link.label}</span>
                        </Link>
                    </TooltipTrigger>
                    <TooltipContent side="right">{link.label}</TooltipContent>
                </Tooltip>
            ))}
          </nav>
          {userRole === 'Admin' && (
            <nav className="mt-auto flex flex-col items-center gap-4 px-2 py-4">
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
          )}
        </TooltipProvider>
      ) : null}
    </aside>
  );
}
