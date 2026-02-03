'use client';

import Link from 'next/link';
import { Button } from '../ui/button';
import { ItemFormDialog } from '../inventory/item-form';
import { useLanguage } from '@/context/language-provider';
import React from 'react';
import type { Unit, InventoryItem } from '@/lib/types';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';

interface DashboardSidebarProps {
  warehouseName: string;
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
}

export function DashboardSidebar({ warehouseName, warehouseId, userRole }: DashboardSidebarProps) {
  const { t } = useLanguage();
  const firestore = useFirestore();
  const { user } = useUser();
  
  const unitsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'units');
  }, [firestore, user]);
  
  const inventoryQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'inventoryItems'), where('warehouse', '==', warehouseName));
  }, [firestore, warehouseName, user]);
    
  const { data: unitsData } = useCollection<Unit>(unitsQuery);
  const { data: allItemsData } = useCollection<InventoryItem>(inventoryQuery);

  const units = unitsData || [];
  const allItems = allItemsData || [];
  
  return (
    <aside className="hidden border-r bg-background sm:flex sm:flex-col w-64 p-4">
        <div className="mb-4">
            <h2 className="text-xl font-bold">{warehouseName}</h2>
        </div>
        
        <ItemFormDialog warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={units} allItems={allItems}>
            <Button className="w-full mb-4">{t('sidebar.addItem')}</Button>
        </ItemFormDialog>

        <nav className="flex flex-col gap-2">
            {/* The nav links have been moved to inventory-client.tsx to ensure they are always visible */}
        </nav>

        {userRole === 'Admin' && (
        <div className="mt-auto">
            <Link
                href="/"
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
                <ArrowLeft className="h-4 w-4" />
                {t('warehouse.backToAdmin')}
            </Link>
        </div>
        )}
    </aside>
  );
}
