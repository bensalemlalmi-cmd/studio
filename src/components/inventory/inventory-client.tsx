'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import type { InventoryItem, Vehicle, Unit } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { InventoryList } from '@/components/inventory/inventory-list';
import { ItemFormDialog } from '@/components/inventory/item-form';
import { Button } from '@/components/ui/button';
import { PlusCircle, Search } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { VehicleManagementDialog } from '@/components/vehicle/vehicle-management-dialog';
import { UnitManagementDialog } from '../inventory/unit-management-dialog';
import { ImportDialog } from './import-dialog';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';


interface InventoryClientProps {
  warehouseName: string;
  userRole: 'Admin' | 'Employé';
  warehouseId: string;
}

function InventorySkeleton() {
    return (
        <div className="flex flex-col gap-4 h-full">
            <Skeleton className="h-14 w-full" />
            <div className="flex justify-end gap-2">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-10 w-40" />
                <Skeleton className="h-10 w-32" />
            </div>
            <div className="flex-1 min-h-0">
                <div className="space-y-2">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-40 w-full" />
                    <Skeleton className="h-40 w-full" />
                </div>
            </div>
        </div>
    )
}


export function InventoryClient({ warehouseName, userRole, warehouseId }: InventoryClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const { t } = useLanguage();
  const { toast } = useToast();
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  const inventoryItemsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName))
  }, [firestore, warehouseName, user]);
  
  const vehiclesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'vehicles');
  }, [firestore, user]);
  
  const unitsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'units');
  }, [firestore, user]);
  
  const { data: itemsData, isLoading: itemsLoading, error: itemsError } = useCollection<InventoryItem>(inventoryItemsQuery);
  const { data: vehiclesData, isLoading: vehiclesLoading, error: vehiclesError } = useCollection<Vehicle>(vehiclesQuery);
  const { data: unitsData, isLoading: unitsLoading, error: unitsError } = useCollection<Unit>(unitsQuery);

  const items = itemsData || [];
  const vehicles = vehiclesData || [];
  const units = unitsData || [];

  const isLoading = isUserLoading || itemsLoading || vehiclesLoading || unitsLoading;

  const warehouseUrl = `/warehouse/${warehouseId}`;
  const navLinks = [
    { href: warehouseUrl, label: t('warehouse.headerTitle')},
    { href: `${warehouseUrl}/statistics`, label: t('sidebar.statistics'), role: 'Admin' },
    { href: `${warehouseUrl}/reports`, label: t('sidebar.reports') },
    { href: `${warehouseUrl}/history`, label: t('sidebar.history') },
    { href: `${warehouseUrl}/inventory-count`, label: t('sidebar.inventoryCount'), role: 'Admin' },
    { href: `${warehouseUrl}/delivery-note`, label: t('sidebar.addDeliveryNote') },
    { href: `${warehouseUrl}/purchase-order`, label: t('sidebar.addPurchaseOrder') },
    { href: `${warehouseUrl}/search-delivery-notes`, label: t('sidebar.searchDeliveryNote'), role: 'Admin' },
    { href: `${warehouseUrl}/search-purchase-orders`, label: t('sidebar.searchPurchaseOrder'), role: 'Admin' },
  ];

  useEffect(() => {
    if (itemsError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load inventory: ${itemsError.message}` });
    if (vehiclesError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load vehicles: ${vehiclesError.message}` });
    if (unitsError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load units: ${unitsError.message}` });
  }, [itemsError, vehiclesError, unitsError, toast]);
  
  const baseFilteredItems = useMemo(() => (items).filter(item =>
    item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.barcode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.ref || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.supplier || '').toLowerCase().includes(searchTerm.toLowerCase())
  ), [items, searchTerm]);
  
  const filteredItems = showLowStockOnly 
    ? baseFilteredItems.filter(item => item.qty <= item.min_stock)
    : baseFilteredItems;

  if (isLoading) {
      return <InventorySkeleton />;
  }

  return (
    <div className="flex flex-col gap-4">
       <div className="border-b pb-4 mb-2">
         <nav className="flex flex-wrap gap-2">
            {navLinks.map((link) => (
                (link.role && link.role !== userRole) ? null : (
                <Link
                    key={link.href}
                    href={link.href}
                    passHref
                >
                    <Button
                        variant={pathname === link.href ? 'default' : 'outline'}
                    >
                        {link.label}
                    </Button>
                </Link>
                )
            ))}
        </nav>
      </div>

      <div className="space-y-4">
        <div className="relative w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground" />
            <Input
                type="search"
                placeholder={t('warehouse.searchPlaceholder')}
                className="w-full pl-14 h-14 text-lg"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />
        </div>
        <div className="flex justify-end gap-2">
            <Button
              variant={showLowStockOnly ? "destructive" : "outline"}
              className="items-center gap-2"
              onClick={() => setShowLowStockOnly(!showLowStockOnly)}
            >
              {t('warehouse.lowStockFilter')}
            </Button>
            
            {userRole === 'Admin' && (
                <div className="flex items-center gap-2">
                    <UnitManagementDialog units={units} allItems={items}>
                        <Button variant="outline" className="items-center gap-2">
                            {t('unitManagement.title')}
                        </Button>
                    </UnitManagementDialog>
                    <VehicleManagementDialog vehicles={vehicles} warehouseId={warehouseId}>
                        <Button variant="outline" className="items-center gap-2">
                            {t('warehouse.manageVehicles')}
                        </Button>
                    </VehicleManagementDialog>
                    <ImportDialog warehouseName={warehouseName} onImportSuccess={() => router.refresh()} />
                </div>
            )}
            
            <ItemFormDialog warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={units} allItems={items}>
                <Button className="items-center gap-2 bg-accent hover:bg-accent/90">
                    <PlusCircle className="h-4 w-4" />
                    {t('warehouse.addItem')}
                </Button>
            </ItemFormDialog>
        </div>
      </div>
      
      <InventoryList items={filteredItems} warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={units} allItems={items} />
    </div>
  );
}
