'use client';

import type { User, Unit, InventoryItem } from '@/lib/types';
import { UserNav } from '@/components/dashboard/user-nav';
import { Button } from '@/components/ui/button';
import {
    PlusCircle,
    Building
} from 'lucide-react';
import Link from 'next/link';
import { LanguageSwitcher } from '../language-switcher';
import { ItemFormDialog } from '../inventory/item-form';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useLanguage } from '@/context/language-provider';

export function DashboardHeader({ user, storeName, warehouseId }: { user: Omit<User, 'password'>, storeName: string, warehouseId: string }) {
  const { t } = useLanguage();
  const warehouseUrl = `/warehouse/${warehouseId}`;
  
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  
  const unitsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return collection(firestore, 'units');
  }, [firestore, authUser]);
  
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', storeName));
  }, [firestore, storeName, authUser]);
    
  const { data: unitsData } = useCollection<Unit>(unitsQuery);
  const { data: allItemsData } = useCollection<InventoryItem>(inventoryQuery);

  const units = unitsData || [];
  const allItems = allItemsData || [];
  
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-background px-4 md:px-6">
        {/* Left Side */}
        <Link href={warehouseUrl} className="flex items-center gap-2 font-semibold">
            <Building className="h-6 w-6 text-primary" />
            <span className="hidden sm:inline">{storeName}</span>
        </Link>
        
        {/* Right Side */}
        <div className="flex items-center gap-2 sm:gap-4">
            <ItemFormDialog warehouseName={storeName} warehouseId={warehouseId} userRole={user.role} units={units} allItems={allItems}>
                <Button>
                    <PlusCircle className="h-4 w-4 mr-0 sm:mr-2" />
                    <span className="hidden sm:inline">{t('warehouse.addItem')}</span>
                </Button>
            </ItemFormDialog>
            <LanguageSwitcher />
            <UserNav user={user} />
        </div>
    </header>
  );
}
