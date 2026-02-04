import type { PropsWithChildren } from 'react';
import { WarehouseNav } from '@/components/dashboard/warehouse-nav';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function WarehouseLayout({ children, params }: PropsWithChildren<{ params: { warehouseId: string } }>) {
    const session = await getSession();
    if (!session) {
        redirect('/login');
    }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
        <WarehouseNav user={session.user} warehouseId={params.warehouseId} />
        {children}
    </div>
  );
}
