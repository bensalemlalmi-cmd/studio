'use client';

import { useState, useActionState, useEffect, useRef, useCallback } from 'react';
import type { Store, User, InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { addStoreAction, deleteStoreAction, addUserAction, editUserAction, deleteUserAction } from '@/app/actions';
import Link from 'next/link';

import { UserNav } from '@/components/dashboard/user-nav';
import { LanguageSwitcher } from '../language-switcher';
import { Skeleton } from '@/components/ui/skeleton';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Building, MoreHorizontal, PlusCircle, Trash2, ArrowRight, Package, DollarSign } from 'lucide-react';

function UserForm({ stores, user, onFinished }: { stores: Store[], user?: User, onFinished: () => void }) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const action = user ? editUserAction : addUserAction;
    const [state, formAction] = useActionState(action, undefined);
    const formRef = useRef<HTMLFormElement>(null);
    const [selectedRole, setSelectedRole] = useState(user?.role || '');
    const [selectedWarehouse, setSelectedWarehouse] = useState(user?.warehouse || '');

    useEffect(() => {
        if (state?.success) {
            toast({ title: t('adminDashboard.success'), description: state.message });
            onFinished();
        } else if (state?.message && !state.errors) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
        }
    }, [state, toast, t, onFinished]);

    return (
        <form action={formAction} ref={formRef} className="space-y-4">
            {user && <input type="hidden" name="userId" value={user.id} />}
             <input type="hidden" name="role" value={selectedRole} />
            <div className="space-y-2">
                <label htmlFor="username">{t('login.usernameLabel')}</label>
                <Input id="username" name="username" defaultValue={user?.username || ''} required />
                {state?.errors?.username && <p className="text-sm text-destructive">{state.errors.username[0]}</p>}
            </div>
            <div className="space-y-2">
                <label htmlFor="password">{t('login.passwordLabel')} {user && `(${t('adminDashboard.passwordOptional')})`}</label>
                <Input id="password" name="password" type="password" placeholder={user ? t('adminDashboard.passwordPlaceholder') : '••••••••'} required={!user} />
                {state?.errors?.password && <p className="text-sm text-destructive">{state.errors.password[0]}</p>}
            </div>
            <div className="space-y-2">
                <label htmlFor="role">{t('adminDashboard.role')}</label>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                    <SelectTrigger id="role"><SelectValue placeholder={t('adminDashboard.selectRole')} /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Admin">{t('adminDashboard.admin')}</SelectItem>
                        <SelectItem value="Employé">{t('adminDashboard.employee')}</SelectItem>
                    </SelectContent>
                </Select>
                 {state?.errors?.role && <p className="text-sm text-destructive">{state.errors.role[0]}</p>}
            </div>
            {selectedRole === 'Employé' && (
                <div className="space-y-2">
                    <input type="hidden" name="warehouse" value={selectedWarehouse} />
                    <label htmlFor="warehouse">{t('adminDashboard.assignWarehouse')}</label>
                    <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                        <SelectTrigger id="warehouse"><SelectValue placeholder={t('adminDashboard.selectWarehouse')} /></SelectTrigger>
                        <SelectContent>
                            {stores.map(store => (
                                <SelectItem key={store.id} value={store.store_name}>{store.store_name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {state?.errors?.warehouse && <p className="text-sm text-destructive">{state.errors.warehouse[0]}</p>}
                </div>
            )}
             <DialogFooter>
                <Button type="submit">{user ? t('itemForm.saveChanges') : t('adminDashboard.add')}</Button>
            </DialogFooter>
        </form>
    )
}

function AdminDashboardSkeleton() {
    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                <div className="flex items-center gap-2">
                    <Skeleton className="h-6 w-6" />
                    <Skeleton className="h-6 w-48" />
                </div>
                <div className="ml-auto flex items-center gap-4">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-10 w-10 rounded-full" />
                </div>
            </header>
            <main className="flex-1 p-4 sm:px-6 sm:py-0">
                <div className="mb-8">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-96 mt-2" />
                </div>
                
                <div className="space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <Skeleton className="h-7 w-48" />
                                <Skeleton className="h-10 w-40" />
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <Skeleton className="h-32 rounded-lg" />
                                <Skeleton className="h-32 rounded-lg" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                             <CardTitle className="flex items-center justify-between">
                                <Skeleton className="h-7 w-48" />
                                <Skeleton className="h-10 w-40" />
                            </CardTitle>
                            <CardDescription><Skeleton className="h-4 w-80" /></CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-48 w-full rounded-md" />
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}


interface AdminDashboardClientProps {
    sessionUser: Omit<User, 'password'>;
    stores: Store[];
    users: User[];
    inventory: InventoryItem[];
}

export function AdminDashboardClient({ sessionUser, stores, users, inventory }: AdminDashboardClientProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const [addStoreDialogOpen, setAddStoreDialogOpen] = useState(false);
    const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
    const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined);
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);
    
    const [addStoreState, addStoreFormAction] = useActionState(addStoreAction, { success: false, message: '', errors: {} });
    const addStoreFormRef = useRef<HTMLFormElement>(null);

    const inventoryByStore = (storeName: string) => {
        return inventory.filter(item => item.warehouse === storeName);
    }

    useEffect(() => {
        if (addStoreState?.success) {
            toast({ title: t('adminDashboard.success'), description: addStoreState.message });
            setAddStoreDialogOpen(false);
            addStoreFormRef.current?.reset();
        } else if (addStoreState?.message && !addStoreState.errors) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: addStoreState.message });
        }
    }, [addStoreState, toast, t]);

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
    
    const handleAddUserFinished = useCallback(() => {
        setAddUserDialogOpen(false);
    }, []);

    const handleEditUserFinished = useCallback(() => {
        setEditUserDialogOpen(false);
        setSelectedUser(undefined);
    }, []);

    if (!isClient) {
        return <AdminDashboardSkeleton />;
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
                
                <div className="space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                {t('adminDashboard.manageWarehouses')}
                                <Dialog open={addStoreDialogOpen} onOpenChange={setAddStoreDialogOpen}>
                                    <DialogTrigger asChild>
                                        <Button><PlusCircle className="mr-2 h-4 w-4" />{t('adminDashboard.addNewWarehouse')}</Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-md">
                                        <DialogHeader>
                                            <DialogTitle>{t('adminDashboard.addNewWarehouse')}</DialogTitle>
                                        </DialogHeader>
                                        <form action={addStoreFormAction} ref={addStoreFormRef}>
                                            <div className="space-y-4 py-4">
                                                <div className="space-y-2">
                                                    <label htmlFor="store_name">{t('adminDashboard.warehouseName')}</label>
                                                    <Input id="store_name" name="store_name" placeholder={t('adminDashboard.warehouseNamePlaceholder')} />
                                                    {addStoreState?.errors?.store_name && <p className="text-sm text-destructive">{addStoreState.errors.store_name[0]}</p>}
                                                </div>
                                            </div>
                                            <DialogFooter>
                                                <Button type="submit">{t('adminDashboard.add')}</Button>
                                            </DialogFooter>
                                        </form>
                                    </DialogContent>
                                </Dialog>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {stores.map(store => {
                                     const storeInventory = inventoryByStore(store.store_name);
                                     const itemCount = storeInventory.length;
                                     const totalValue = storeInventory.reduce((acc, item) => acc + (item.qty * item.pmp), 0);

                                    return (
                                        <div key={store.id} className="group relative">
                                            <Link
                                                href={`/warehouse/${store.store_name.toLowerCase().replace(/ /g, '-')}`}
                                                className="block rounded-lg border bg-card text-card-foreground shadow-sm hover:border-primary/50 transition-all duration-300 no-underline h-full"
                                                prefetch={false}
                                            >
                                                <div className="p-4">
                                                    <div className="flex items-center justify-between">
                                                         <div className="p-3 bg-primary/10 rounded-full">
                                                            <Building className="h-6 w-6 text-primary" />
                                                        </div>
                                                         <div className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <ArrowRight className="h-5 w-5" />
                                                         </div>
                                                    </div>
                                                    <h3 className="text-lg font-bold mt-4">{store.store_name}</h3>
                                                </div>
                                                <div className="border-t px-4 py-3">
                                                    <div className="flex justify-between items-center text-sm">
                                                        <div className="flex items-center gap-2 text-muted-foreground">
                                                            <Package className="h-4 w-4" />
                                                            <span>{t('adminDashboard.items', { count: itemCount })}</span>
                                                        </div>
                                                         <div className="flex items-center gap-2 text-muted-foreground">
                                                            <DollarSign className="h-4 w-4" />
                                                            <span>{totalValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} DA</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </Link>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>{t('adminDashboard.deleteWarehouseTitle')}</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            {t('adminDashboard.deleteWarehouseDesc')} <strong>{store.store_name}</strong>?
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteStore(store.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    )
                                })}
                                {stores.length === 0 && (
                                    <p className="text-sm text-muted-foreground col-span-full">{t('adminDashboard.noWarehouses')}</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                {t('adminDashboard.userManagement')}
                                <Button onClick={() => setAddUserDialogOpen(true)}><PlusCircle className="mr-2 h-4 w-4" />{t('adminDashboard.addNewUser')}</Button>
                            </CardTitle>
                            <CardDescription>{t('adminDashboard.userManagementDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Username</TableHead>
                                        <TableHead>Role</TableHead>
                                        <TableHead>Warehouse</TableHead>
                                        <TableHead><span className="sr-only">Actions</span></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {users.map(user => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium">{user.username}</TableCell>
                                            <TableCell>{user.role}</TableCell>
                                            <TableCell>{user.warehouse || 'N/A'}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => {setSelectedUser(user); setEditUserDialogOpen(true);}}>{t('adminDashboard.editUser')}</DropdownMenuItem>
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild><DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>{t('adminDashboard.deleteUser')}</DropdownMenuItem></AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>{t('adminDashboard.deleteUserTitle')}</AlertDialogTitle>
                                                                    <AlertDialogDescription>{t('adminDashboard.deleteUserDesc')} <strong>{user.username}</strong>?</AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeleteUser(user.id)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </main>
            <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('adminDashboard.addNewUser')}</DialogTitle>
                    </DialogHeader>
                    {isClient && <UserForm stores={stores} onFinished={handleAddUserFinished} />}
                </DialogContent>
            </Dialog>
             <Dialog open={editUserDialogOpen} onOpenChange={(isOpen) => {
                setEditUserDialogOpen(isOpen);
                if (!isOpen) {
                    setSelectedUser(undefined);
                }
            }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('adminDashboard.editUserTitle')}</DialogTitle>
                        <CardDescription>{t('adminDashboard.editUserDesc')}</CardDescription>
                    </DialogHeader>
                    {isClient && selectedUser && <UserForm stores={stores} user={selectedUser} onFinished={handleEditUserFinished} />}
                </DialogContent>
            </Dialog>
        </div>
    );
}
