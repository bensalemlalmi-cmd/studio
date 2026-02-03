import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Providers } from '@/components/providers';
import { getSession } from '@/lib/auth';
import { DashboardSidebar } from '@/components/dashboard/sidebar';
import { DashboardHeader } from '@/components/dashboard/header';

export const metadata: Metadata = {
  title: 'DTP Inventory Manager',
  description: 'Inventory Management System',
};

function capitalize(str: string) {
    if (!str) return '';
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const session = await getSession();
    // This is safe because this component is only rendered when session exists.
    const sessionUser = session!.user; 
    
    const headersList = headers();
    const pathname = headersList.get('x-invoke-path') || '';
    const warehouseId = pathname.split('/')[2];
    const warehouseName = capitalize(warehouseId);

    return (
        <div className="flex min-h-screen w-full">
            <DashboardSidebar warehouseName={warehouseName} warehouseId={warehouseId} userRole={sessionUser.role} />
            <div className="flex flex-1 flex-col overflow-hidden">
                <DashboardHeader user={sessionUser} storeName={warehouseName} />
                <main className="flex-1 overflow-y-auto bg-muted/40 p-4 md:p-6">{children}</main>
            </div>
        </div>
    );
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  const headersList = headers();
  const pathname = headersList.get('x-invoke-path') || '';

  const showDashboardLayout = session && pathname.startsWith('/warehouse/');

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <Providers>
          {showDashboardLayout ? (
            <DashboardLayout>{children}</DashboardLayout>
          ) : (
            children
          )}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
