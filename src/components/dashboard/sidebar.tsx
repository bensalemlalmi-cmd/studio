'use client';
import type { User } from '@/lib/types';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutGrid, BarChart3, FileText, History, ClipboardList,
    Truck, ShoppingCart, FileSearch, PackageCheck, Building, ArrowLeft
} from 'lucide-react';
import {
    Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel,
    SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarSeparator, SidebarTrigger, SidebarGroupContent
} from '@/components/ui/sidebar';
import { useLanguage } from '@/context/language-provider';
import { UserNav } from './user-nav';
import { LanguageSwitcher } from '../language-switcher';

export function WarehouseSidebar({ user, warehouseId }: { user: Omit<User, 'password'>, warehouseId: string }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const warehouseUrl = `/warehouse/${warehouseId}`;
  
  const navLinks = [
    { href: warehouseUrl, label: t('warehouse.headerTitle'), icon: <LayoutGrid /> },
    { href: `${warehouseUrl}/statistics`, label: t('sidebar.statistics'), role: 'Admin', icon: <BarChart3 /> },
    { href: `${warehouseUrl}/reports`, label: t('reports.title'), icon: <FileText /> },
    { href: `${warehouseUrl}/history`, label: t('sidebar.history'), icon: <History /> },
    { href: `${warehouseUrl}/inventory-count`, label: t('sidebar.inventoryCount'), role: 'Admin', icon: <ClipboardList /> },
  ];
  
  const operationsLinks = [
    { href: `${warehouseUrl}/delivery-note`, label: t('sidebar.addDeliveryNote'), icon: <Truck /> },
    { href: `${warehouseUrl}/purchase-order`, label: t('sidebar.addPurchaseOrder'), icon: <ShoppingCart /> },
    { href: `${warehouseUrl}/purchase-reception`, label: t('sidebar.purchaseReception'), role: 'Admin', icon: <PackageCheck /> },
  ];

  const searchLinks = [
    { href: `${warehouseUrl}/search-delivery-notes`, label: t('sidebar.searchDeliveryNote'), role: 'Admin', icon: <FileSearch /> },
    { href: `${warehouseUrl}/search-purchase-orders`, label: t('sidebar.searchPurchaseOrder'), role: 'Admin', icon: <FileSearch /> },
  ];

  return (
    <Sidebar>
        <SidebarContent>
            <div className="flex flex-col gap-2 p-2">
                <div className="p-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Building className="h-6 w-6 text-primary" />
                        <h1 className="text-lg font-bold group-data-[collapsible=icon]:hidden">
                            DTP Inventory
                        </h1>
                    </div>
                     <SidebarTrigger className="hidden md:flex" />
                </div>
                {user.role === 'Admin' && (
                    <Link href="/">
                        <SidebarMenuButton tooltip="Retour au tableau de bord Admin">
                            <ArrowLeft />
                            <span className="group-data-[collapsible=icon]:hidden">Retour Admin</span>
                        </SidebarMenuButton>
                    </Link>
                 )}
            </div>
            
            <SidebarSeparator />

            <SidebarGroup>
                <SidebarGroupLabel>Général</SidebarGroupLabel>
                <SidebarGroupContent>
                    <SidebarMenu>
                        {navLinks.map(link => (
                            (!link.role || link.role === user.role) && (
                                <SidebarMenuItem key={link.href}>
                                    <Link href={link.href}>
                                        <SidebarMenuButton isActive={pathname === link.href} tooltip={link.label}>
                                            {link.icon}
                                            <span className="group-data-[collapsible=icon]:hidden">{link.label}</span>
                                        </SidebarMenuButton>
                                    </Link>
                                </SidebarMenuItem>
                            )
                        ))}
                    </SidebarMenu>
                </SidebarGroupContent>
            </SidebarGroup>
            
            <SidebarSeparator />

            <SidebarGroup>
                <SidebarGroupLabel>Opérations</SidebarGroupLabel>
                <SidebarGroupContent>
                    <SidebarMenu>
                        {operationsLinks.map(link => (
                            (!link.role || link.role === user.role) && (
                                <SidebarMenuItem key={link.href}>
                                    <Link href={link.href}>
                                        <SidebarMenuButton isActive={pathname === link.href} tooltip={link.label}>
                                            {link.icon}
                                            <span className="group-data-[collapsible=icon]:hidden">{link.label}</span>
                                        </SidebarMenuButton>
                                    </Link>
                                </SidebarMenuItem>
                            )
                        ))}
                    </SidebarMenu>
                </SidebarGroupContent>
            </SidebarGroup>

            {user.role === 'Admin' && (
                <>
                    <SidebarSeparator />
                    <SidebarGroup>
                        <SidebarGroupLabel>Recherche</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {searchLinks.map(link => (
                                    <SidebarMenuItem key={link.href}>
                                        <Link href={link.href}>
                                            <SidebarMenuButton isActive={pathname === link.href} tooltip={link.label}>
                                                {link.icon}
                                                <span className="group-data-[collapsible=icon]:hidden">{link.label}</span>
                                            </SidebarMenuButton>
                                        </Link>
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </>
            )}
        </SidebarContent>
        <SidebarFooter>
            <div className="flex flex-col gap-2 p-2 items-center group-data-[collapsible=icon]:hidden">
                <LanguageSwitcher />
            </div>
            <SidebarSeparator />
            <div className="p-2">
                <UserNav user={user} />
            </div>
        </SidebarFooter>
    </Sidebar>
  );
}

export function WarehouseFooter() {
  const { t } = useLanguage();
  return (
    <footer className="text-center p-4 text-xs text-muted-foreground">
      {t('general.developedBy')}
    </footer>
  );
}
