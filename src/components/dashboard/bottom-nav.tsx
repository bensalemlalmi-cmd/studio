'use client';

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
    ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useLanguage } from '@/context/language-provider';
import { cn } from '@/lib/utils';
import type { User } from '@/lib/types';

export function BottomNavBar({ user, warehouseId }: { user: Omit<User, 'password'>; warehouseId: string }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const warehouseUrl = `/warehouse/${warehouseId}`;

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
    <footer className="fixed bottom-0 left-0 right-0 z-50 md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:w-auto">
      <TooltipProvider>
        <div className="flex h-16 items-center justify-around rounded-none border-t bg-background/95 p-2 backdrop-blur-sm md:h-auto md:flex-row md:gap-1 md:rounded-full md:border md:shadow-lg">
          {navLinks.map(link => (
            (!link.role || link.role === user.role) && (
              <Tooltip key={link.href}>
                <TooltipTrigger asChild>
                  <Link href={link.href} passHref>
                    <Button
                      variant={pathname === link.href ? 'secondary' : 'ghost'}
                      size="icon"
                      className={cn("h-12 w-12 rounded-full", {
                        'bg-primary text-primary-foreground hover:bg-primary/90': pathname === link.href
                      })}
                    >
                      {link.icon}
                      <span className="sr-only">{link.label}</span>
                    </Button>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="top" className="hidden md:block">
                  <p>{link.label}</p>
                </TooltipContent>
              </Tooltip>
            )
          ))}
          {user.role === 'Admin' && (
            <>
              <div className="h-6 w-px bg-border mx-1 hidden md:block" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link href="/" passHref>
                    <Button variant='ghost' size="icon" className="h-12 w-12 rounded-full">
                      <ArrowLeft className="h-5 w-5" />
                      <span className="sr-only">{t('warehouse.backToAdmin')}</span>
                    </Button>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="top" className="hidden md:block">
                  <p>{t('warehouse.backToAdmin')}</p>
                </TooltipContent>
              </Tooltip>
            </>
          )}
        </div>
      </TooltipProvider>
    </footer>
  );
}
