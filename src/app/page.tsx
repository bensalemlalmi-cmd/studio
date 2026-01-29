import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getStores } from '@/lib/data';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Building, Users, PlusCircle } from 'lucide-react';
import { UserNav } from '@/components/dashboard/user-nav';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default async function Home() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  if (session.user.role === 'Employé' && session.user.warehouse) {
    const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
    redirect(`/warehouse/${warehouseSlug}`);
  }

  const stores = await getStores();

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
        <div className="flex items-center gap-2">
          <Building className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold">DTP Inventory Manager</h1>
        </div>
        <div className="ml-auto flex items-center gap-4">
          <UserNav user={session.user} />
        </div>
      </header>
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <div className="mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Admin Dashboard</h2>
          <p className="text-muted-foreground">Select a warehouse to manage or perform administrative tasks.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Manage Warehouses</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {stores.map(store => (
                <Link key={store.id} href={`/warehouse/${store.store_name.toLowerCase().replace(/ /g, '-')}`} passHref>
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Building className="h-4 w-4" />
                    {store.store_name}
                  </Button>
                </Link>
              ))}
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="w-full gap-2 bg-accent hover:bg-accent/90">
                    <PlusCircle className="h-4 w-4" />
                    Add New Warehouse
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Warehouse</DialogTitle>
                    <DialogDescription>
                      This feature is not yet implemented. In a full application, this would open a form to create a new warehouse.
                    </DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
              <Dialog>
                <DialogTrigger asChild>
                  <Button className="w-full gap-2">
                    <Users className="h-4 w-4" />
                    Manage Users
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>User Management</DialogTitle>
                    <DialogDescription>
                       This feature is not yet implemented. In a full application, this would allow adding, editing, and removing users.
                    </DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
              <p className="mt-4 text-sm text-muted-foreground">
                Add, edit, or remove employee accounts.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
