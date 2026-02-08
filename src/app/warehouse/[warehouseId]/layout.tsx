import type { PropsWithChildren } from 'react';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { WarehouseSidebar, WarehouseFooter } from '@/components/dashboard/sidebar';
import { DashboardHeader } from '@/components/dashboard/header';

function capitalize(str: string) {
    if (!str) return '';
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export default async function WarehouseLayout({ children, params }: PropsWithChildren<{ params: { warehouseId: string } }>) {
    const session = await getSession();
    if (!session) {
        redirect('/login');
    }
    
    const warehouseName = capitalize(params.warehouseId);

    return (
        <div className='bg-muted/40'>
            <SidebarProvider>
                <WarehouseSidebar user={session.user} warehouseId={params.warehouseId} />
                <SidebarInset>
                    <div className="flex flex-col min-h-screen w-full">
                        <DashboardHeader user={session.user} storeName={warehouseName} warehouseId={params.warehouseId} />
                        <main className="flex-1 overflow-y-auto p-4 md:p-6">
                            {children}
                        </main>
                        <WarehouseFooter />
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </div>
    );
}
