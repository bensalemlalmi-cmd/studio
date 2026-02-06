'use client';

import type { User } from '@/lib/types';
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
    PackageCheck,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useLanguage } from '@/context/language-provider';
import { cn } from '@/lib/utils';
import { UserNav } from './user-nav';
import { LanguageSwitcher } from '../language-switcher';

export function WarehouseNav({ user, warehouseId }: { user: Omit<User, 'password'>, warehouseId: string }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const warehouseUrl = `/warehouse/${warehouseId}`;
  
  const navLinks = [
    { href: warehouseUrl, label: t('warehouse.headerTitle'), icon: <LayoutGrid className="h-5 w-5" /> },
    { href: `${warehouseUrl}/statistics`, label: t('sidebar.statistics'), role: 'Admin', icon: <BarChart3 className="h-5 w-5" /> },
    { href: `${warehouseUrl}/reports`, label: t('reports.title'), icon: <FileText className="h-5 w-5" /> },
    { href: `${warehouseUrl}/history`, label: t('sidebar.history'), icon: <History className="h-5 w-5" /> },
    { href: `${warehouseUrl}/inventory-count`, label: t('sidebar.inventoryCount'), role: 'Admin', icon: <ClipboardList className="h-5 w-5" /> },
    { href: `${warehouseUrl}/delivery-note`, label: t('sidebar.addDeliveryNote'), icon: <Truck className="h-5 w-5" /> },
    { href: `${warehouseUrl}/purchase-order`, label: t('sidebar.addPurchaseOrder'), icon: <ShoppingCart className="h-5 w-5" /> },
    { href: `${warehouseUrl}/purchase-reception`, label: t('sidebar.purchaseReception'), role: 'Admin', icon: <PackageCheck className="h-5 w-5" /> },
    { href: `${warehouseUrl}/search-delivery-notes`, label: t('sidebar.searchDeliveryNote'), role: 'Admin', icon: <FileSearch className="h-4 w-4" /> },
    { href: `${warehouseUrl}/search-purchase-orders`, label: t('sidebar.searchPurchaseOrder'), role: 'Admin', icon: <FileSearch className="h-4 w-4" /> },
  ];

  return (
    <div className="grid grid-cols-3 w-full items-center gap-4 p-2 bg-card border rounded-lg shadow-sm">
      <div /> {/* Empty left column for spacing */}
      
      <TooltipProvider>
        <div className="flex items-center justify-center gap-1 rounded-full bg-muted/40 p-1">
          {navLinks.map(link => (
            (!link.role || link.role === user.role) && (
              <Tooltip key={link.href}>
                <TooltipTrigger asChild>
                  <Link
                    href={link.href}
                    className={cn(
                      buttonVariants({ variant: pathname === link.href ? 'secondary' : 'ghost', size: 'icon' }),
                      "h-10 w-10 rounded-full",
                      {
                        'bg-primary text-primary-foreground hover:bg-primary/90': pathname === link.href
                      }
                    )}
                  >
                    {link.icon}
                    <span className="sr-only">{link.label}</span>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p>{link.label}</p>
                </TooltipContent>
              </Tooltip>
            )
          ))}
        </div>
      </TooltipProvider>

      <div className="flex items-center justify-end gap-2">
        <LanguageSwitcher />
        <UserNav user={user} />
      </div>
    </div>
  );
}
