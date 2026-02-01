'use client';

import { useState, useEffect } from 'react';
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
import { Skeleton } from '@/components/ui/skeleton';
import { ImportDialog } from './import-dialog';

interface InventoryClientProps {
  initialItems: InventoryItem[];
  warehouseName: string;
  userRole: 'Admin' | 'Employé';
  vehicles: Vehicle[];
  units: Unit[];
  warehouseId: string;
}

export function InventoryClient({ initialItems, warehouseName, userRole, vehicles, units, warehouseId }: InventoryClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const { t } = useLanguage();
  const [isClient, setIsClient] = useState(false);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const baseFilteredItems = initialItems.filter(item =>
    item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.barcode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.ref?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.supplier?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const filteredItems = showLowStockOnly 
    ? baseFilteredItems.filter(item => item.qty <= item.min_stock)
    : baseFilteredItems;

  if (!isClient) {
    return (
        <div className="flex flex-col gap-4 h-full">
            <div className="space-y-4">
                <Skeleton className="h-14 w-full" />
                <div className="flex justify-end gap-2">
                    <Skeleton className="h-10 w-36" />
                    <Skeleton className="h-10 w-40" />
                    <Skeleton className="h-10 w-44" />
                    <Skeleton className="h-10 w-44" />
                    <Skeleton className="h-10 w-40" />
                </div>
            </div>
            <div className="flex-1 min-h-0">
                <div className="space-y-2 pr-4">
                    <Skeleton className="h-12 w-full" />
                    <div className="p-4 border rounded-lg">
                        <Skeleton className="h-28 w-full" />
                    </div>
                    <Skeleton className="h-12 w-full" />
                     <div className="p-4 border rounded-lg">
                        <Skeleton className="h-28 w-full" />
                    </div>
                </div>
            </div>
        </div>
    );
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
            <UnitManagementDialog units={units} warehouseId={warehouseId}>
                <Button variant="outline" className="items-center gap-2">
                    <Ruler className="h-4 w-4" />
                    {t('unitManagement.title')}
                </Button>
            </UnitManagementDialog>
            <VehicleManagementDialog vehicles={vehicles} warehouseId={warehouseId}>
                <Button variant="outline" className="items-center gap-2">
                    <Truck className="h-4 w-4" />
                    {t('warehouse.manageVehicles')}
                </Button>
            </VehicleManagementDialog>
            <ImportDialog warehouseName={warehouseName} onImportSuccess={() => router.refresh()} />
            <ItemFormDialog warehouseName={warehouseName} userRole={userRole} units={units} allItems={initialItems}>
                <Button className="items-center gap-2 bg-accent hover:bg-accent/90">
                    <PlusCircle className="h-4 w-4" />
                    {t('warehouse.addItem')}
                </Button>
            </ItemFormDialog>
        </div>
      </div>
      
      <div className="flex-1 min-h-0">
        <InventoryList items={filteredItems} warehouseName={warehouseName} userRole={userRole} units={units} allItems={initialItems} />
      </div>
    </div>
  );
}
