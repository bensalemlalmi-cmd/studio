'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Building, Users, PlusCircle, MoreHorizontal, Trash2 } from 'lucide-react';
import { UserNav } from '@/components/dashboard/user-nav';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Store, User } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { LanguageSwitcher } from '../language-switcher';
import React, { useState, useEffect, useActionState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { addStoreAction, deleteStoreAction, addUserAction, deleteUserAction, editUserAction } from '@/app/actions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '../ui/skeleton';

// Add Warehouse Form Component
function AddWarehouseForm({ setOpen }: { setOpen: (open: boolean) => void }) {
  const { t } = useLanguage();
  const [state, formAction] = useActionState(addStoreAction, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if(state?.success) {
      toast({ title: t('adminDashboard.success'), description: state.message });
      setOpen(false);
    } else if (state?.message && !state.errors) {
      toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
    }
  }, [state, setOpen, toast, t]);

  return (
    <form action={formAction} className="space-y-4 py-4">
      <div>
        <Label htmlFor="store_name">{t('adminDashboard.warehouseName')}</Label>
        <Input id="store_name" name="store_name" placeholder={t('adminDashboard.warehouseNamePlaceholder')} required />
        {state?.errors?.store_name && <p className="text-sm text-destructive mt-1">{state.errors.store_name[0]}</p>}
      </div>
      <DialogFooter>
        <Button type="submit">{t('adminDashboard.add')}</Button>
      </DialogFooter>
    </form>
  )
}

// Add User Form Component
function AddUserForm({ stores, setOpen }: { stores: Store[], setOpen: (open: boolean) => void }) {
  const { t } = useLanguage();
  const [state, formAction] = useActionState(addUserAction, undefined);
  const { toast } = useToast();
  const [role, setRole] = useState<'Admin' | 'Employé' | ''>('');

  useEffect(() => {
    if(state?.success) {
      toast({ title: t('adminDashboard.success'), description: state.message });
      setOpen(false);
    } else if (state?.message) {
      toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
    }
  }, [state, setOpen, toast, t]);

  return (
     <form action={formAction} className="space-y-4 py-4">
      <div>
        <Label htmlFor="username">{t('login.usernameLabel')}</Label>
        <Input id="username" name="username" placeholder="john.doe" required />
        {state?.errors?.username && <p className="text-sm text-destructive mt-1">{state.errors.username[0]}</p>}
      </div>
      <div>
        <Label htmlFor="password">{t('login.passwordLabel')}</Label>
        <Input id="password" name="password" type="password" required />
        {state?.errors?.password && <p className="text-sm text-destructive mt-1">{state.errors.password[0]}</p>}
      </div>
      <div>
        <Label htmlFor="role">{t('adminDashboard.role')}</Label>
        <Select name="role" required onValueChange={(value) => setRole(value as 'Admin' | 'Employé')}>
            <SelectTrigger>
                <SelectValue placeholder={t('adminDashboard.selectRole')} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="Admin">{t('adminDashboard.admin')}</SelectItem>
                <SelectItem value="Employé">{t('adminDashboard.employee')}</SelectItem>
            </SelectContent>
        </Select>
        {state?.errors?.role && <p className="text-sm text-destructive mt-1">{state.errors.role[0]}</p>}
      </div>
      {role === 'Employé' && (
        <div>
          <Label htmlFor="warehouse">{t('adminDashboard.assignWarehouse')}</Label>
          <Select name="warehouse" required>
              <SelectTrigger>
                  <SelectValue placeholder={t('adminDashboard.selectWarehouse')} />
              </SelectTrigger>
              <SelectContent>
                  {stores.map(store => (
                    <SelectItem key={store.id} value={store.store_name}>{store.store_name}</SelectItem>
                  ))}
              </SelectContent>
          </Select>
          {state?.errors?.warehouse && <p className="text-sm text-destructive mt-1">{state.errors.warehouse[0]}</p>}
        </div>
      )}
      <DialogFooter>
        <Button type="submit">{t('adminDashboard.add')}</Button>
      </DialogFooter>
    </form>
  )
}

function EditUserForm({ user, stores, setOpen }: { user: User, stores: Store[], setOpen: (open: boolean) => void }) {
  const { t } = useLanguage();
  const [state, formAction] = useActionState(editUserAction, undefined);
  const { toast } = useToast();
  const [role, setRole] = useState<'Admin' | 'Employé' | ''>(user.role);

  useEffect(() => {
    if(state?.success) {
      toast({ title: t('adminDashboard.success'), description: state.message });
      setOpen(false);
    } else if (state?.message && !state.errors) {
      toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
    }
  }, [state, setOpen, toast, t]);

  return (
     <form action={formAction} className="space-y-4 py-4">
      <input type="hidden" name="userId" value={user.id} />
      <div>
        <Label htmlFor="username">{t('login.usernameLabel')}</Label>
        <Input id="username" name="username" defaultValue={user.username} required />
        {state?.errors?.username && <p className="text-sm text-destructive mt-1">{state.errors.username[0]}</p>}
      </div>
      <div>
        <Label htmlFor="password">{t('login.passwordLabel')} <span className="text-xs text-muted-foreground">({t('adminDashboard.passwordOptional')})</span></Label>
        <Input id="password" name="password" type="password" placeholder={t('adminDashboard.passwordPlaceholder')} />
        {state?.errors?.password && <p className="text-sm text-destructive mt-1">{state.errors.password[0]}</p>}
      </div>
      <div>
        <Label htmlFor="role">{t('adminDashboard.role')}</Label>
        <Select name="role" required defaultValue={user.role} onValueChange={(value) => setRole(value as 'Admin' | 'Employé')}>
            <SelectTrigger>
                <SelectValue placeholder={t('adminDashboard.selectRole')} />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="Admin">{t('adminDashboard.admin')}</SelectItem>
                <SelectItem value="Employé">{t('adminDashboard.employee')}</SelectItem>
            </SelectContent>
        </Select>
        {state?.errors?.role && <p className="text-sm text-destructive mt-1">{state.errors.role[0]}</p>}
      </div>
      {role === 'Employé' && (
        <div>
          <Label htmlFor="warehouse">{t('adminDashboard.assignWarehouse')}</Label>
          <Select name="warehouse" defaultValue={user.warehouse}>
              <SelectTrigger>
                  <SelectValue placeholder={t('adminDashboard.selectWarehouse')} />
              </SelectTrigger>
              <SelectContent>
                  {stores.map(store => (
                    <SelectItem key={store.id} value={store.store_name}>{store.store_name}</SelectItem>
                  ))}
              </SelectContent>
          </Select>
          {state?.errors?.warehouse && <p className="text-sm text-destructive mt-1">{state.errors.warehouse[0]}</p>}
        </div>
      )}
      <DialogFooter>
        <Button type="submit">{t('itemForm.saveChanges')}</Button>
      </DialogFooter>
    </form>
  )
}


interface AdminDashboardClientProps {
    sessionUser: Omit<User, 'password'>;
    stores: Store[];
    users: User[];
}

export function AdminDashboardClient({ sessionUser, stores, users }: AdminDashboardClientProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [isAddWarehouseOpen, setIsAddWarehouseOpen] = useState(false);
    const [isAddUserOpen, setIsAddUserOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const handleDeleteStore = async (id: number) => {
        const result = await deleteStoreAction(id);
        if (result.success) {
            toast({ title: t('adminDashboard.success'), description: result.message });
        } else {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
        }
    };

    const handleDeleteUser = async (id: number) => {
        const result = await deleteUserAction(id);
        if (result.success) {
            toast({ title: t('adminDashboard.success'), description: result.message });
        } else {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: result.message });
        }
    };

    if (!isClient) {
        return (
             <div className="flex min-h-screen w-full flex-col bg-muted/40">
                <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                    <div className="flex items-center gap-2">
                        <Building className="h-6 w-6 text-primary" />
                        <h1 className="text-xl font-bold">DTP Inventory Manager</h1>
                    </div>
                    <div className="ml-auto flex items-center gap-4">
                        <LanguageSwitcher />
                        <UserNav user={sessionUser} />
                    </div>
                </header>
                <main className="flex-1 p-4 sm:px-6 sm:py-0">
                    <div className="mb-8">
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="h-4 w-96 mt-2" />
                    </div>
                     <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        <Card>
                             <CardHeader>
                                <CardTitle><Skeleton className="h-7 w-48" /></CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-2">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full mt-2" />
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /><Skeleton className="h-7 w-40" /></CardTitle>
                                <CardDescription><Skeleton className="h-4 w-full" /></CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3">
                                <Skeleton className="h-16 w-full" />
                                <Skeleton className="h-16 w-full" />
                                <Skeleton className="h-10 w-full mt-2" />
                            </CardContent>
                        </Card>
                    </div>
                </main>
            </div>
        )
    }
    
    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <div className="flex items-center gap-2">
            <Building className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">DTP Inventory Manager</h1>
            </div>
            <div className="ml-auto flex items-center gap-4">
                <LanguageSwitcher />
                <UserNav user={sessionUser} />
            </div>
        </header>
        <main className="flex-1 p-4 sm:px-6 sm:py-0">
            <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight">{t('adminDashboard.title')}</h2>
            <p className="text-muted-foreground">{t('adminDashboard.description')}</p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
                <CardHeader>
                    <CardTitle>{t('adminDashboard.manageWarehouses')}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                    {stores.map(store => (
                        <div key={store.id} className="flex items-center gap-2">
                             <Link
                                href={`/warehouse/${store.store_name.toLowerCase().replace(/ /g, '-')}`}
                                className="flex-grow rounded-md border bg-background p-2 text-center text-sm font-medium hover:bg-accent hover:text-accent-foreground"
                                prefetch={false}
                            >
                                {store.store_name}
                            </Link>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10 flex-shrink-0">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>{t('adminDashboard.deleteWarehouseTitle')}</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            {t('adminDashboard.deleteWarehouseDesc')} <strong>{store.store_name}</strong>.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDeleteStore(store.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    ))}
                    <Dialog open={isAddWarehouseOpen} onOpenChange={setIsAddWarehouseOpen}>
                        <DialogTrigger asChild>
                            <Button className="w-full gap-2 mt-2 bg-accent hover:bg-accent/90">
                                <PlusCircle className="h-4 w-4" />
                                {t('adminDashboard.addNewWarehouse')}
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{t('adminDashboard.addNewWarehouse')}</DialogTitle>
                            </DialogHeader>
                            <AddWarehouseForm setOpen={setIsAddWarehouseOpen} />
                        </DialogContent>
                    </Dialog>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />{t('adminDashboard.userManagement')}</CardTitle>
                <CardDescription>{t('adminDashboard.userManagementDesc')}</CardDescription>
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
                            <DropdownMenuLabel>{t('adminDashboard.actions')}</DropdownMenuLabel>
                            <DropdownMenuItem onSelect={() => setEditingUser(user)}>{t('adminDashboard.editUser')}</DropdownMenuItem>
                            <AlertDialog>
                                <AlertDialogTrigger asChild disabled={user.id === sessionUser.id}>
                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={user.id === sessionUser.id} className="text-destructive focus:text-destructive-foreground focus:bg-destructive">{t('adminDashboard.deleteUser')}</DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>{t('adminDashboard.deleteUserTitle')}</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            {t('adminDashboard.deleteUserDesc')} <strong>{user.username}</strong>?
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDeleteUser(user.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    </div>
                ))}
                <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
                    <DialogTrigger asChild>
                    <Button variant="outline" className="mt-2 w-full gap-2">
                        <PlusCircle className="h-4 w-4" />
                        {t('adminDashboard.addNewUser')}
                    </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('adminDashboard.addNewUser')}</DialogTitle>
                        </DialogHeader>
                        <AddUserForm stores={stores} setOpen={setIsAddUserOpen} />
                    </DialogContent>
                </Dialog>
                </CardContent>
            </Card>
            </div>
        </main>
        <Dialog open={!!editingUser} onOpenChange={(isOpen) => !isOpen && setEditingUser(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('adminDashboard.editUserTitle')}</DialogTitle>
                    <DialogDescription>{t('adminDashboard.editUserDesc')}</DialogDescription>
                </DialogHeader>
                {editingUser && <EditUserForm user={editingUser} stores={stores} setOpen={(isOpen) => { if (!isOpen) setEditingUser(null) }} />}
            </DialogContent>
        </Dialog>
        </div>
    )
}
