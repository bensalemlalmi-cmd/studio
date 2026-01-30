import type { PropsWithChildren } from 'react';
import { getStoreByName, getUnits, getInventoryByWarehouse } from '@/lib/data';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { DashboardHeader } from '@/components/dashboard/header';
import type { User, InventoryItem } from '@/lib/types';

export default async function WarehouseLayout({ 
    children, 
    params 
}: PropsWithChildren<{ params: { warehouseId: string } }>) {
  // Bypassing auth for debugging.
  // We'll use a mock admin user to ensure all permissions are granted.
  const sessionUser: Omit<User, 'password'> = {
    id: 1,
    username: 'admin',
    role: 'Admin',
  };

  const store = await getStoreByName(params.warehouseId);
  if (!store) {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            Warehouse not found.
        </div>
    )
  }
  
  const units = await getUnits();
  const allItems = await getInventoryByWarehouse(params.warehouseId);

  return (
    <div className="flex min-h-screen w-full">
      <DashboardSidebar warehouseName={store.store_name} userRole={sessionUser.role} units={units} allItems={allItems} />
      <div className="flex flex-1 flex-col">
        <DashboardHeader user={sessionUser} storeName={store.store_name} />
        <main className="flex-1 bg-muted/40 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
