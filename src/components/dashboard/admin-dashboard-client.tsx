'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Store, User, InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { UserNav } from '@/components/dashboard/user-nav';
import { LanguageSwitcher } from '../language-switcher';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Building, MoreHorizontal, PlusCircle, Trash2, ArrowRight, Package, DollarSign } from 'lucide-react';
import { UserForm } from './user-form';
import { useAuth, useFirestore, addDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { Skeleton } from '../ui/skeleton';

interface AdminDashboardClientProps {
    sessionUser: Omit<User, 'password'>;
}

function AdminDashboardSkeleton() {
    return (
        <div className="p-4 sm:px-6 sm:py-0 space-y-8">
            <div className="mb-8">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-96 mt-2" />
            </div>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <Skeleton className="h-7 w-48" />
                        <Skeleton className="h-10 w-44" />
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <Skeleton className="h-40 w-full" />
                        <Skeleton className="h-40 w-full" />
                        <Skeleton className="h-40 w-full" />
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <Skeleton className="h-7 w-48" />
                        <Skeleton className="h-10 w-40" />
                    </CardTitle>
                    <Skeleton className="h-4 w-80" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

export function AdminDashboardClient({ sessionUser }: AdminDashboardClientProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const auth = useAuth();

    const [isLoading, setIsLoading] = useState(true);
    const [stores, setStores] = useState<Store[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [inventory, setInventory] = useState<InventoryItem[]>([]);

    useEffect(() => {
        if (!auth || !firestore) return;

        // This is the main subscription to auth state.
        // It ensures Firestore listeners are only set up AFTER a user is confirmed.
        const authUnsubscribe = auth.onAuthStateChanged(user => {
            if (user) {
                // User is signed in, set up Firestore listeners.
                const listeners: Unsubscribe[] = [];

                const storesUnsubscribe = onSnapshot(collection(firestore, 'stores'), 
                    (snapshot) => {
                        const storesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Store[];
                        setStores(storesData);
                    },
                    (error) => { console.error("Error fetching stores:", error); setStores([]); }
                );
                listeners.push(storesUnsubscribe);

                const usersUnsubscribe = onSnapshot(collection(firestore, 'users'),
                    (snapshot) => {
                        const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as User[];
                        setUsers(usersData);
                    },
                    (error) => { console.error("Error fetching users:", error); setUsers([]); }
                );
                listeners.push(usersUnsubscribe);
                
                const inventoryUnsubscribe = onSnapshot(collection(firestore, 'inventoryItems'),
                    (snapshot) => {
                        const inventoryData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as InventoryItem[];
                        setInventory(inventoryData);
                    },
                    (error) => { console.error("Error fetching inventory:", error); setInventory([]); }
                );
                listeners.push(inventoryUnsubscribe);

                setIsLoading(false);

                // This function will be called when the user signs out
                return () => {
                    listeners.forEach(unsubscribe => unsubscribe());
                };
            } else {
                // User is signed out.
                setIsLoading(false);
                setStores([]);
                setUsers([]);
                setInventory([]);
            }
        });

        // Cleanup the auth subscription when the component unmounts.
        return () => authUnsubscribe();
    }, [auth, firestore]);

    const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined);
    const [addStoreDialogOpen, setAddStoreDialogOpen] = useState(false);
    
    const addStoreFormRef = useRef<HTMLFormElement>(null);

    const inventoryByStore = (storeName: string) => {
        return inventory.filter(item => item.warehouse === storeName);
    }
    
    const handleAddStore = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!firestore) return;

        const formData = new FormData(e.currentTarget);
        const storeName = formData.get('store_name') as string;

        if (!storeName || !storeName.trim()) {
            toast({
                variant: 'destructive',
                title: t('adminDashboard.error'),
                description: "Warehouse name cannot be empty.",
            });
            return;
        }

        const storesCollection = collection(firestore, 'stores');
        addDocumentNonBlocking(storesCollection, { storeName: storeName.trim() });

        toast({
            title: t('adminDashboard.success'),
            description: `Warehouse "${storeName.trim()}" creation initiated.`,
        });

        addStoreFormRef.current?.reset();
        setAddStoreDialogOpen(false);
    };

    const handleDeleteStore = async (store: Store) => {
        if (!firestore) return;
        const storeInventory = inventory.filter(item => item.warehouse === store.storeName);

        if (storeInventory.length > 0) {
            toast({
                variant: 'destructive',
                title: t('adminDashboard.error'),
                description: `Cannot delete "${store.storeName}" because it contains inventory items.`,
            });
            return;
        }

        const storeRef = doc(firestore, 'stores', store.id);
        deleteDocumentNonBlocking(storeRef);
        toast({
            title: t('adminDashboard.success'),
            description: `Deletion for warehouse "${store.storeName}" initiated.`,
        });
    };

    const handleDeleteUser = async (userId: string) => {
        if (!firestore) return;
        
        if (sessionUser.id === userId) {
            toast({
                variant: 'destructive',
                title: t('adminDashboard.error'),
                description: "You cannot delete your own account.",
            });
            return;
        }

        const userRef = doc(firestore, 'users', userId);
        deleteDocumentNonBlocking(userRef);

        toast({
            title: t('adminDashboard.success'),
            description: "User deletion initiated.",
        });
    };
    
    const handleEditUserFinished = useCallback(() => {
        setEditUserDialogOpen(false);
        setSelectedUser(undefined);
    }, []);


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
                {isLoading ? <AdminDashboardSkeleton /> : (
                    <>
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
                                                <form ref={addStoreFormRef} onSubmit={handleAddStore}>
                                                    <div className="space-y-4 py-4">
                                                        <div className="space-y-2">
                                                            <label htmlFor="store_name">{t('adminDashboard.warehouseName')}</label>
                                                            <Input id="store_name" name="store_name" placeholder={t('adminDashboard.warehouseNamePlaceholder')} required />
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
                                            const storeInventory = inventoryByStore(store.storeName);
                                            const itemCount = storeInventory.length;
                                            const totalValue = storeInventory.reduce((acc, item) => acc + (item.qty * item.pmp), 0);

                                            return (
                                                <div key={store.id} className="group relative">
                                                    <Link
                                                        href={`/warehouse/${store.storeName.toLowerCase().replace(/ /g, '-')}`}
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
                                                            <h3 className="text-lg font-bold mt-4">{store.storeName}</h3>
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
                                                                    {t('adminDashboard.deleteWarehouseDesc')} <strong>{store.storeName}</strong>?
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteStore(store)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            )
                                        })}
                                        {stores.length === 0 && !isLoading && (
                                            <p className="text-sm text-muted-foreground col-span-full">{t('adminDashboard.noWarehouses')}</p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center justify-between">
                                        {t('adminDashboard.userManagement')}
                                        <Button><PlusCircle className="mr-2 h-4 w-4" />{t('adminDashboard.addNewUser')}</Button>
                                    </CardTitle>
                                    <CardDescription>{t('adminDashboard.userManagementDesc')}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>{t('adminDashboard.username')}</TableHead>
                                                <TableHead>{t('adminDashboard.role')}</TableHead>
                                                <TableHead>Warehouse</TableHead>
                                                <TableHead><span className="sr-only">Actions</span></TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {users.map(user => (
                                                <TableRow key={user.id}>
                                                    <TableCell className="font-medium">{user.email}</TableCell>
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
                                                                            <AlertDialogDescription>{t('adminDashboard.deleteUserDesc')} <strong>{user.email}</strong>?</AlertDialogDescription>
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
                                             {users.length === 0 && !isLoading && (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="h-24 text-center">{t('deliveryNote.noResults')}</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    </>
                )}
            </main>
             <Dialog open={editUserDialogOpen} onOpenChange={(isOpen) => {
                if (!isOpen) {
                    setSelectedUser(undefined);
                }
                setEditUserDialogOpen(isOpen);
            }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('adminDashboard.editUserTitle')}</DialogTitle>
                        <CardDescription>{t('adminDashboard.editUserDesc')}</CardDescription>
                    </DialogHeader>
                    {selectedUser && <UserForm key={selectedUser.id} stores={stores} user={selectedUser} onFinished={handleEditUserFinished} />}
                </DialogContent>
            </Dialog>
        </div>
    );
}
