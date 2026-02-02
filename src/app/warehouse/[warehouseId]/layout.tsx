import type { PropsWithChildren } from 'react';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { DashboardHeader } from '@/components/dashboard/header';
import type { User } from '@/lib/types';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { notFound } from 'next/navigation';

// Helper function to capitalize words
function capitalize(str: string) {
    return str.replace(/\b\w/g, l => l.toUpperCase());
}

export default async function WarehouseLayout({ 
    children, 
    params 
}: PropsWithChildren<{ params: { warehouseId: string } }>) {
  
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  const sessionUser = session.user;

  // The warehouse name is derived from the slug.
  // e.g., "my-warehouse" -> "My Warehouse"
  const warehouseName = capitalize(params.warehouseId.replace(/-/g, ' '));
  const warehouseId = params.warehouseId;

  // Data fetching for units and allItems will be moved to DashboardSidebar
  return (
    <div className="flex min-h-screen w-full">
      <DashboardSidebar warehouseName={warehouseName} warehouseId={warehouseId} userRole={sessionUser.role} />
      <div className="flex flex-1 flex-col">
        <DashboardHeader user={sessionUser} storeName={warehouseName} />
        <main className="flex-1 bg-muted/40 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
