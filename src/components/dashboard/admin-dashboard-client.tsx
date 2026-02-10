'use client';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import Link from 'next/link';
import type { Store, User, InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { UserNav } from '@/components/dashboard/user-nav';
import { LanguageSwitcher } from '../language-switcher';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Building, MoreHorizontal, PlusCircle, Trash2, ArrowRight, Package, DollarSign, Loader2, Edit, AlertTriangle } from 'lucide-react';
import { UserForm } from './user-form';
import { useFirestore, useUser, addDocumentNonBlocking, deleteDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, writeBatch, getDoc } from 'firebase/firestore';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Skeleton } from '@/components/ui/skeleton';
import { AddUserForm } from './add-user-form';
import { AdminCharts } from './admin-charts';

interface AdminDashboardClientProps {
    sessionUser: Omit<User, 'password'>;
}

async function seedInitialData(firestore: any) {
  const batch = writeBatch(firestore);

  const storesData = [{ storeName: "Magasin Principal" }, { storeName: "Magasin Secondaire" }];
  storesData.forEach(store => {
      const storeRef = doc(collection(firestore, "stores"));
      batch.set(storeRef, store);
  });

  const unitsData = [{ name: "Pièce" }, { name: "Kg" }, { name: "Litre" }, { name: "Mètre" }, { name: "Jeu" }];
  unitsData.forEach(unit => {
      const unitRef = doc(collection(firestore, "units"));
      batch.set(unitRef, unit);
  });

  const vehiclesData = [
      { registrationNumber: "12345-116-01", type: "Camion" },
      { registrationNumber: "54321-116-02", type: "Voiture" }
  ];
  vehiclesData.forEach(vehicle => {
      const vehicleRef = doc(collection(firestore, "vehicles"));
      batch.set(vehicleRef, vehicle);
  });

  const beneficiariesData = [{ name: "Service A" }, { name: "Service B" }];
  beneficiariesData.forEach(beneficiary => {
      const beneficiaryRef = doc(collection(firestore, "beneficiaries"));
      batch.set(beneficiaryRef, beneficiary);
  });
  
  const itemsData = [
      { itemName: "Filtre à air", brand: "Bosch", category: "Filtres", qty: 50, pmp: 850.50, unit: "Pièce", minStock: 10, imagePath: PlaceHolderImages[0].imageUrl, imageHint: PlaceHolderImages[0].imageHint, supplier: 'Fournisseur A' },
      { itemName: "Huile Moteur", brand: "10W40", category: "Lubrifiants", qty: 100, pmp: 3200.00, unit: "Litre", minStock: 20, imagePath: PlaceHolderImages[1].imageUrl, imageHint: PlaceHolderImages[1].imageHint, supplier: 'Fournisseur B' },
      { itemName: "Pneu", brand: "205/55 R16", category: "Pneumatiques", qty: 24, pmp: 12500.00, unit: "Pièce", minStock: 8, imagePath: PlaceHolderImages[2].imageUrl, imageHint: PlaceHolderImages[2].imageHint, supplier: 'Fournisseur A' },
  ];

  itemsData.forEach((item, index) => {
      const itemRef = doc(collection(firestore, "inventoryItems"));
      batch.set(itemRef, {
          ...item,
          warehouse: "Magasin Principal",
          entryDate: new Date().toISOString(),
          barcode: `BC${Date.now().toString().slice(-6)}${Math.floor(Math.random()*100)}`,
          ref: `${item.category.substring(0,3).toUpperCase()}-00${index+1}`
      });
  });

  await batch.commit();
}


function DashboardSkeleton() {
    return (
        <div className="flex-1 p-4 sm:px-6 sm:py-0 space-y-8">
            <div className="mb-8">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-96 mt-2" />
            </div>
            {/* KPI Skeletons */}
            <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
            </div>
            {/* Charts Skeletons */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
                <Skeleton className="lg:col-span-4 h-80" />
                <Skeleton className="lg:col-span-3 h-80" />
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <Skeleton className="h-8 w-48" />
                        <Skeleton className="h-10 w-44" />
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Skeleton className="h-44 w-full" />
                    <Skeleton className="h-44 w-full" />
                </CardContent>
            </Card>
        </div>
    )
}

function WelcomeScreen() {
    const { t } = useLanguage();
    return (
        <div className="flex h-[80vh] w-full flex-col items-center justify-center text-center">
            <Building className="h-16 w-16 text-primary mb-6 animate-pulse" />
            <h2 className="text-3xl font-bold tracking-tight mb-2">{t('adminDashboard.welcomeTitle')}</h2>
            <p className="text-lg text-muted-foreground mb-4 max-w-md">{t('adminDashboard.setupInProgress')}</p>
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
    )
}


export function AdminDashboardClient({ sessionUser }: AdminDashboardClientProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();

    const [showSeedingScreen, setShowSeedingScreen] = useState(false);

    const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
    const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);
    const [addStoreDialogOpen, setAddStoreDialogOpen] = useState(false);
    
    const addStoreFormRef = useRef<HTMLFormElement>(null);

    const isSessionValid = useMemo(() => {
        if (isUserLoading || !user) return false;
        return user.uid === sessionUser.id;
    }, [isUserLoading, user, sessionUser.id]);

    const storesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'stores');
    }, [firestore, user]);
    
    const usersQuery = useMemoFirebase(() => {
        if (!firestore || !user || !isSessionValid || sessionUser.role !== 'Admin') return null;
        return collection(firestore, 'users');
    }, [firestore, user, sessionUser.role, isSessionValid]);
    
    const inventoryQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'inventoryItems');
    }, [firestore, user]);
    
    const { data: storesData, isLoading: storesLoading, error: storesError } = useCollection<Store>(storesQuery);
    const { data: usersData, isLoading: usersLoading, error: usersError } = useCollection<User>(usersQuery);
    const { data: inventoryData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);

    const stores = storesData || [];
    const users = usersData || [];
    const inventory = inventoryData || [];

    const isLoading = isUserLoading || storesLoading || usersLoading || inventoryLoading;

    // KPI Calculations
    const { totalInventoryValue, totalUniqueItems, lowStockItemsCount } = useMemo(() => {
        if (!inventory || inventory.length === 0) {
            return { totalInventoryValue: 0, totalUniqueItems: 0, lowStockItemsCount: 0 };
        }
        const totalValue = inventory.reduce((acc, item) => acc + item.qty * item.pmp, 0);
        const lowStockCount = inventory.filter(item => item.qty <= item.minStock).length;
        return {
            totalInventoryValue: totalValue,
            totalUniqueItems: inventory.length,
            lowStockItemsCount: lowStockCount,
        };
    }, [inventory]);


    useEffect(() => {
        if (!firestore || isUserLoading) return;

        let isMounted = true;

        const checkAndSeedData = async () => {
            const metadataRef = doc(firestore, 'metadata', 'user_setup');
            try {
                const metadataSnap = await getDoc(metadataRef);
                if (isMounted && (!metadataSnap.exists() || !metadataSnap.data()?.seedDataImported)) {
                    setShowSeedingScreen(true);
                    
                    await seedInitialData(firestore);
                    
                    const batch = writeBatch(firestore);
                    batch.set(doc(firestore, 'users', sessionUser.id), sessionUser, { merge: true });
                    batch.set(metadataRef, { adminExists: true, seedDataImported: true }, { merge: true });
                    await batch.commit();

                    if (isMounted) {
                        toast({
                            title: "Données initiales chargées",
                            description: "L'application a été initialisée avec des données de démonstration.",
                        });
                        setShowSeedingScreen(false);
                    }
                }
            } catch (error: any) {
                console.error("Error seeding data:", error);
                if (isMounted) {
                     toast({
                        variant: 'destructive',
                        title: "Erreur lors de l'initialisation",
                        description: error.message || "Impossible de charger les données de démonstration.",
                    });
                    setShowSeedingScreen(false);
                }
            }
        };

        checkAndSeedData();

        return () => {
            isMounted = false;
        };
    }, [firestore, isUserLoading, sessionUser, toast]);
    
    useEffect(() => {
        if (storesError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load warehouse data: ${storesError.message}` });
        if (usersError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load user data: ${usersError.message}` });
        if (inventoryError) toast({ variant: 'destructive', title: 'Error', description: `Failed to load inventory data: ${inventoryError.message}` });
    }, [storesError, usersError, inventoryError, toast]);
    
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
    
    const handleEditUserFinished = useCallback(() => {
        setEditUserDialogOpen(false);
        setSelectedUser(undefined);
    }, []);

    const handleDeleteUser = () => {
        if (!userToDelete || !firestore) return;

        // 1. Delete user profile from /users
        const userDocRef = doc(firestore, 'users', userToDelete.id);
        deleteDocumentNonBlocking(userDocRef);

        // 2. Delete username lookup from /usernames, if it exists
        if (userToDelete.username) {
            const usernameDocRef = doc(firestore, 'usernames', userToDelete.username);
            deleteDocumentNonBlocking(usernameDocRef);
        }

        toast({ 
            title: t('adminDashboard.success'), 
            description: `La suppression des données pour '${userToDelete.username || userToDelete.email}' a été initiée.` 
        });

        setUserToDelete(null);
    };

    const mainHeader = (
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
    );

    if (isLoading && stores.length === 0) {
      return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            {mainHeader}
            <main className="flex-1 p-4 sm:px-6 sm:py-0">
                 {showSeedingScreen ? <WelcomeScreen /> : <DashboardSkeleton />}
            </main>
        </div>
      );
    }

    return (
        <div className="flex min-h-screen w-full flex-col bg-muted/40">
            {mainHeader}
            
            <main className="flex-1 p-4 sm:px-6 sm:py-0 space-y-8">
                 <div className="mb-8">
                    <h1 className="text-2xl font-bold">{t('adminDashboard.title')}</h1>
                    <p className="text-muted-foreground">{t('adminDashboard.description')}</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('adminDashboard.totalInventoryValue')}</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                        <div className="text-2xl font-bold">{totalInventoryValue.toLocaleString('fr-FR')} DA</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('adminDashboard.totalUniqueItems')}</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                        <div className="text-2xl font-bold">{totalUniqueItems}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{t('adminDashboard.lowStockAlerts')}</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                        <div className="text-2xl font-bold text-destructive">{lowStockItemsCount}</div>
                        </CardContent>
                    </Card>
                </div>

                <AdminCharts inventory={inventory} stores={stores} />

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle>{t('adminDashboard.manageWarehouses')}</CardTitle>
                            <Dialog open={addStoreDialogOpen} onOpenChange={setAddStoreDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button>
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        {t('adminDashboard.addNewWarehouse')}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>{t('adminDashboard.addNewWarehouse')}</DialogTitle>
                                    </DialogHeader>
                                    <form ref={addStoreFormRef} onSubmit={handleAddStore}>
                                        <div className="grid gap-4 py-4">
                                            <Input
                                                id="store_name"
                                                name="store_name"
                                                placeholder={t('adminDashboard.warehouseNamePlaceholder')}
                                                required
                                            />
                                        </div>
                                        <div className="mt-4 flex justify-end">
                                            <Button type="submit">{t('adminDashboard.add')}</Button>
                                        </div>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {stores.length > 0 ? (
                            stores.map(store => {
                                const storeItems = inventory.filter(i => i.warehouse === store.storeName);
                                const totalValue = storeItems.reduce((acc, item) => acc + item.qty * item.pmp, 0);
                                const lowStockCount = storeItems.filter(item => item.qty <= item.minStock).length;
                                const warehouseSlug = store.storeName.toLowerCase().replace(/ /g, '-');

                                return (
                                    <Link href={`/warehouse/${warehouseSlug}`} key={store.id} className="block group rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
                                        <Card className="h-full flex flex-col cursor-pointer transition-all duration-200 ease-in-out border-2 border-border group-hover:border-primary group-hover:shadow-xl group-hover:-translate-y-1">
                                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                                <CardTitle className="text-lg font-bold">{store.storeName}</CardTitle>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="h-8 w-8 z-10 relative"
                                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                                        >
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                                    {t('warehouse.delete')}
                                                                </DropdownMenuItem>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>{t('adminDashboard.deleteWarehouseTitle')}</AlertDialogTitle>
                                                                    <AlertDialogDescription>{t('adminDashboard.deleteWarehouseDesc')} <strong>{store.storeName}</strong>?</AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>{t('warehouse.cancel')}</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeleteStore(store)} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </CardHeader>
                                            <CardContent className="flex-grow space-y-1">
                                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                    <Package className="h-4 w-4" />
                                                    <span>{t('adminDashboard.items', { count: storeItems.length })}</span>
                                                </div>
                                                {lowStockCount > 0 && (
                                                    <div className="flex items-center gap-2 text-sm text-destructive">
                                                        <AlertTriangle className="h-4 w-4" />
                                                        <span>{t('adminDashboard.lowStockItems', {count: lowStockCount})}</span>
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                    <DollarSign className="h-4 w-4" />
                                                    <span>{t('adminDashboard.totalStockValue')}: {totalValue.toLocaleString('fr-FR')} DA</span>
                                                </div>
                                            </CardContent>
                                            <CardFooter className="p-4 pt-0">
                                                <div className="flex items-center text-primary font-semibold transition-transform group-hover:translate-x-1">
                                                    <span>Gérer</span>
                                                    <ArrowRight className="ml-2 h-4 w-4" />
                                                </div>
                                            </CardFooter>
                                        </Card>
                                    </Link>
                                )
                            })
                        ) : (
                            <div className="col-span-full text-center text-muted-foreground py-10">
                                <p>{t('adminDashboard.noWarehouses')}</p>
                                <p className="text-sm">{t('adminDashboard.noWarehousesDesc')}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>{t('adminDashboard.userManagement')}</CardTitle>
                                <CardDescription>{t('adminDashboard.userManagementDesc')}</CardDescription>
                            </div>
                            <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button>
                                        <PlusCircle className="mr-2 h-4 w-4" />
                                        {t('adminDashboard.addNewUser')}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>{t('adminDashboard.addNewUser')}</DialogTitle>
                                    </DialogHeader>
                                    <AddUserForm stores={stores} onFinished={() => setAddUserDialogOpen(false)} />
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('adminDashboard.username')}</TableHead>
                                    <TableHead>{t('adminDashboard.role')}</TableHead>
                                    <TableHead>Entrepôt</TableHead>
                                    <TableHead className="text-right">{t('adminDashboard.actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.map(user => (
                                    <TableRow key={user.id}>
                                        <TableCell>{user.username}</TableCell>
                                        <TableCell>{user.role}</TableCell>
                                        <TableCell>{user.warehouse || 'N/A'}</TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem
                                                        onClick={() => {
                                                            setSelectedUser(user);
                                                            setEditUserDialogOpen(true);
                                                        }}
                                                    >
                                                        <Edit className="mr-2 h-4 w-4" />
                                                        <span>{t('adminDashboard.editUser')}</span>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        onClick={() => setUserToDelete(user)}
                                                        disabled={user.id === sessionUser.id}
                                                        className="text-destructive focus:bg-destructive focus:text-destructive-foreground"
                                                    >
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        <span>{t('adminDashboard.deleteUser')}</span>
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
            
            <footer className="text-center p-4 text-xs text-muted-foreground">
                {t('general.developedBy')}
            </footer>

             <Dialog open={editUserDialogOpen} onOpenChange={(isOpen) => {
                if (!isOpen) {
                    setSelectedUser(undefined);
                }
                setEditUserDialogOpen(isOpen);
            }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('adminDashboard.editUserTitle')}</DialogTitle>
                        <DialogDescription>{t('adminDashboard.editUserDesc')}</DialogDescription>
                    </DialogHeader>
                    {selectedUser && <UserForm key={selectedUser.id} stores={stores} user={selectedUser} onFinished={handleEditUserFinished} />}
                </DialogContent>
            </Dialog>

             <AlertDialog open={!!userToDelete} onOpenChange={(isOpen) => !isOpen && setUserToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('adminDashboard.deleteUserTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>
                           {t('adminDashboard.deleteUserDesc')} <strong>{userToDelete?.username}</strong>?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setUserToDelete(null)}>{t('warehouse.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive hover:bg-destructive/90">{t('warehouse.delete')}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
