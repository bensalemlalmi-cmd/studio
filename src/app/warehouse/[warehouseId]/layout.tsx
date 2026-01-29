import type { PropsWithChildren } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getStoreByName } from '@/lib/data';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { DashboardHeader } from '@/components/dashboard/header';

export default async function WarehouseLayout({ 
    children, 
    params 
}: PropsWithChildren<{ params: { warehouseId: string } }>) {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  const store = await getStoreByName(params.warehouseId);
  if (!store) {
    return (
        <div className="flex h-screen w-full items-center justify-center">
            Warehouse not found.
        </div>
    )
  }

  // Admins can access any warehouse.
  // For other roles like 'Employé', we must enforce warehouse restrictions.
  if (session.user.role !== 'Admin') {
    // Ensure employees can only access their assigned warehouse
    if (session.user.role === 'Employé' && store.store_name !== session.user.warehouse) {
        const employeeWarehouseSlug = session.user.warehouse?.toLowerCase().replace(/ /g, '-');
        redirect(employeeWarehouseSlug ? `/warehouse/${employeeWarehouseSlug}` : '/');
    }
  }

  return (
    <div className="flex min-h-screen w-full">
      <DashboardSidebar warehouseName={store.store_name} userRole={session.user.role} />
      <div className="flex flex-1 flex-col">
        <DashboardHeader user={session.user} storeName={store.store_name} />
        <main className="flex-1 bg-muted/40 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
