'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { InventoryItem, Vehicle, Unit } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { InventoryList } from '@/components/inventory/inventory-list';
import { ItemFormDialog } from '@/components/inventory/item-form';
import { Button } from '@/components/ui/button';
import { Search, PlusCircle, Truck, Ruler, AlertTriangle, FileUp } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { VehicleManagementDialog } from '@/components/vehicle/vehicle-management-dialog';
import { UnitManagementDialog } from '../inventory/unit-management-dialog';
import { ImportDialog } from './import-dialog';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';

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
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const router = useRouter();
  const firestore = useFirestore();
  const { user: firebaseUser, isUserLoading: isAuthLoading } = useUser();

  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !firebaseUser) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
  }, [firestore, firebaseUser, warehouseName]);
  const { data: initialItems, isLoading: isLoadingInventory } = useCollection<InventoryItem>(inventoryQuery);

  const vehiclesQuery = useMemoFirebase(() => (firestore && firebaseUser) ? collection(firestore, 'vehicles') : null, [firestore, firebaseUser]);
  const { data: vehicles, isLoading: isLoadingVehicles } = useCollection<Vehicle>(vehiclesQuery);
  
  const unitsQuery = useMemoFirebase(() => (firestore && firebaseUser) ? collection(firestore, 'units') : null, [firestore, firebaseUser]);
  const { data: units, isLoading: isLoadingUnits } = useCollection<Unit>(unitsQuery);

  const isLoading = isAuthLoading || isLoadingInventory || isLoadingVehicles || isLoadingUnits;

  const items = initialItems || [];
  const vehiclesData = vehicles || [];
  const unitsData = units || [];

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
    <div className="flex flex-col gap-4 h-full">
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
              <AlertTriangle className="h-4 w-4" />
              {t('warehouse.lowStockFilter')}
            </Button>
            
            {userRole === 'Admin' && (
                <div className="flex items-center gap-2">
                    <UnitManagementDialog units={unitsData} allItems={items}>
                        <Button variant="outline" className="items-center gap-2">
                            <Ruler className="h-4 w-4" />
                            {t('unitManagement.title')}
                        </Button>
                    </UnitManagementDialog>
                    <VehicleManagementDialog vehicles={vehiclesData} warehouseId={warehouseId}>
                        <Button variant="outline" className="items-center gap-2">
                            <Truck className="h-4 w-4" />
                            {t('warehouse.manageVehicles')}
                        </Button>
                    </VehicleManagementDialog>
                    <ImportDialog warehouseName={warehouseName} onImportSuccess={() => router.refresh()} />
                </div>
            )}
            
            <ItemFormDialog warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={unitsData} allItems={items}>
                <Button className="items-center gap-2 bg-accent hover:bg-accent/90">
                    <PlusCircle className="h-4 w-4" />
                    {t('warehouse.addItem')}
                </Button>
            </ItemFormDialog>
        </div>
      </div>
      
      <div className="flex-1 min-h-0">
        <InventoryList items={filteredItems} warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={unitsData} allItems={items} />
      </div>
    </div>
  );
}
