import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getStores, getUsers } from '@/lib/data';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Building, Users, PlusCircle, MoreHorizontal } from 'lucide-react';
import { UserNav } from '@/components/dashboard/user-nav';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default async function Home() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  // This page is the Admin dashboard, so other roles should be sent elsewhere.
  if (session.user.role === 'Employé' && session.user.warehouse) {
    const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
    redirect(`/warehouse/${warehouseSlug}`);
  } else if (session.user.role !== 'Admin') {
    // If a user is not an Admin and not an Employee with a warehouse, they should not see the admin dashboard.
    redirect('/login');
  }

  // From here, we can assume the user is an Admin.
  const stores = await getStores();
  const allUsers = await getUsers();
  const users = allUsers.filter(u => u.id !== session.user.id);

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
              <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />User Management</CardTitle>
              <CardDescription>View, add, or edit user accounts.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {users.map(user => (
                <div key={user.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={`https://avatar.vercel.sh/${user.username}.png`} alt={`@${user.username}`} />
                      <AvatarFallback>{user.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{user.username}</p>
                      <p className="text-sm text-muted-foreground">{user.role} {user.warehouse ? ` - ${user.warehouse}`: ''}</p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem>Edit User</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive focus:text-destructive-foreground focus:bg-destructive">Delete User</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
               <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="mt-2 w-full gap-2">
                    <PlusCircle className="h-4 w-4" />
                    Add New User
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New User</DialogTitle>
                    <DialogDescription>
                       This feature is not yet implemented. In a full application, this would open a form to add a new user.
                    </DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
