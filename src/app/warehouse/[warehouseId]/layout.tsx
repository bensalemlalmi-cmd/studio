import type { PropsWithChildren } from 'react';
import { getStoreByName, getUnits, getInventoryByWarehouse } from '@/lib/data';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { DashboardHeader } from '@/components/dashboard/header';
import type { User, InventoryItem } from '@/lib/types';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';

export default async function WarehouseLayout({ 
    children, 
    params 
}: PropsWithChildren<{ params: { warehouseId: string } }>) {
  
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  const sessionUser = session.user;

  const store = await getStoreByName(params.warehouseId);
  if (!store) {
    notFound();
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
