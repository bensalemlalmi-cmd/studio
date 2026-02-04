'use client';

import type { User, Unit, InventoryItem } from '@/lib/types';
import Link from 'next/link';
import {
    Truck,
    ArrowLeft,
    PlusCircle
} from 'lucide-react';
import { UserNav } from '@/components/dashboard/user-nav';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { LanguageSwitcher } from '../language-switcher';
import { ItemFormDialog } from '../inventory/item-form';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { useLanguage } from '@/context/language-provider';


export function DashboardHeader({ user, storeName, warehouseId }: { user: Omit<User, 'password'>, storeName: string, warehouseId: string }) {
  const { t } = useLanguage();
  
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
        {/* Left Side: Store Name & Back Button */}
        <div className="flex items-center gap-4">
            <Link href={`/warehouse/${warehouseId}`} className="flex items-center gap-2 font-semibold">
                 <div className="p-2 bg-primary/10 rounded-full">
                    <Truck className="h-5 w-5 text-primary" />
                </div>
                <span className="hidden sm:inline">{storeName}</span>
            </Link>
            {user.role === 'Admin' && (
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                        <Link href="/" passHref>
                            <Button variant='ghost' size="icon" className="h-10 w-10 rounded-full">
                            <ArrowLeft className="h-5 w-5" />
                            <span className="sr-only">{t('warehouse.backToAdmin')}</span>
                            </Button>
                        </Link>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">
                        <p>{t('warehouse.backToAdmin')}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            )}
        </div>

        {/* Right Side: Actions & User Menu */}
        <div className="flex items-center justify-end gap-2 sm:gap-4">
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
