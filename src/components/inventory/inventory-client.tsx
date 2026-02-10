'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { InventoryItem, Vehicle, Unit } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { InventoryList } from '@/components/inventory/inventory-list';
import { Button } from '@/components/ui/button';
import { PlusCircle, Search, Trash2 } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { VehicleManagementDialog } from '@/components/vehicle/vehicle-management-dialog';
import { UnitManagementDialog } from '../inventory/unit-management-dialog';
import { ImportDialog } from './import-dialog';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, writeBatch } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


interface InventoryClientProps {
  warehouseName: string;
  userRole: 'Admin' | 'Employé';
  warehouseId: string;
}

function InventorySkeleton() {
    return (
        <div className="flex flex-col gap-4 h-[calc(100vh_-_8rem)]">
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
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const router = useRouter();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const pathname = usePathname();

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

  useEffect(() => {
    if (itemsError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load inventory: ${itemsError.message}` });
    if (vehiclesError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load vehicles: ${vehiclesError.message}` });
    if (unitsError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load units: ${unitsError.message}` });
  }, [itemsError, vehiclesError, unitsError, toast]);

  const handleSelectItem = (itemId: string) => {
    setSelectedItems(prev => 
      prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]
    );
  };

  const handleSelectCategory = (categoryItems: InventoryItem[], isSelected: boolean) => {
    const categoryItemIds = categoryItems.map(item => item.id);
    if (isSelected) {
      setSelectedItems(prev => Array.from(new Set([...prev, ...categoryItemIds])));
    } else {
      setSelectedItems(prev => prev.filter(id => !categoryItemIds.includes(id)));
    }
  };
  
  const handleBulkDelete = async () => {
    if (!firestore || selectedItems.length === 0) return;
    
    const batch = writeBatch(firestore);
    selectedItems.forEach(itemId => {
      const itemRef = doc(firestore, 'inventoryItems', itemId);
      batch.delete(itemRef);
    });

    try {
      await batch.commit();
      toast({
        title: t('adminDashboard.success'),
        description: `${selectedItems.length} articles ont été supprimés.`,
      });
      setSelectedItems([]);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('adminDashboard.error'),
        description: `Échec de la suppression des articles: ${error.message}`,
      });
    }
  };
  
  const baseFilteredItems = useMemo(() => (items).filter(item =>
    item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.barcode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.ref || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.supplier || '').toLowerCase().includes(searchTerm.toLowerCase())
  ), [items, searchTerm]);
  
  const filteredItems = showLowStockOnly 
    ? baseFilteredItems.filter(item => item.qty <= item.minStock)
    : baseFilteredItems;

  if (isLoading) {
      return <InventorySkeleton />;
  }

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh_-_8rem)]">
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
                    <ImportDialog warehouseName={warehouseName} onImportSuccess={() => {router.refresh()}} units={units} />
                </div>
            )}
        </div>
      </div>
      
      <div className="flex-grow min-h-0">
        <InventoryList 
            items={filteredItems} 
            warehouseName={warehouseName} 
            warehouseId={warehouseId} 
            userRole={userRole} 
            units={units} 
            allItems={items}
            selectedItems={selectedItems}
            onSelectItem={handleSelectItem}
            onSelectCategory={handleSelectCategory}
            searchTerm={searchTerm}
        />
      </div>

       {selectedItems.length > 0 && (
        <div className="sticky bottom-4 z-20">
            <Card className="shadow-2xl animate-in fade-in-5 slide-in-from-bottom-5">
                <CardContent className="p-4 flex items-center justify-between">
                    <p className="text-sm font-medium">
                        {selectedItems.length} article(s) sélectionné(s)
                    </p>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Supprimer la sélection
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Êtes-vous sûr ?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Cette action est irréversible. {selectedItems.length} articles seront supprimés définitivement.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Annuler</AlertDialogCancel>
                                <AlertDialogAction onClick={handleBulkDelete}>Confirmer la suppression</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}
