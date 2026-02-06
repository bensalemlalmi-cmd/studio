'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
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
import { useFirestore, useUser, addDocumentNonBlocking, deleteDocumentNonBlocking, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, writeBatch, getDoc } from 'firebase/firestore';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Skeleton } from '@/components/ui/skeleton';
import { AddUserForm } from './add-user-form';
import { deleteUserAction } from '@/app/actions';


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
      { itemName: "Filtre à air", category: "Filtres", qty: 50, pmp: 850.50, unit: "Pièce", minStock: 10, imagePath: PlaceHolderImages[0].imageUrl, imageHint: PlaceHolderImages[0].imageHint, supplier: 'Fournisseur A' },
      { itemName: "Huile Moteur 10W40", category: "Lubrifiants", qty: 100, pmp: 3200.00, unit: "Litre", minStock: 20, imagePath: PlaceHolderImages[1].imageUrl, imageHint: PlaceHolderImages[1].imageHint, supplier: 'Fournisseur B' },
      { itemName: "Pneu 205/55 R16", category: "Pneumatiques", qty: 24, pmp: 12500.00, unit: "Pièce", minStock: 8, imagePath: PlaceHolderImages[2].imageUrl, imageHint: PlaceHolderImages[2].imageHint, supplier: 'Fournisseur A' },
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
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                         <Skeleton className="h-8 w-56" />
                        <Skeleton className="h-10 w-40" />
                    </div>
                     <Skeleton className="h-4 w-80 mt-2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    )
}


export function AdminDashboardClient({ sessionUser }: AdminDashboardClientProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser(); // Get user object

    const [isSeeding, setIsSeeding] = useState(false);

    const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
    const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | undefined>(undefined);
    const [userToDelete, setUserToDelete] = useState<User | null>(null);
    const [addStoreDialogOpen, setAddStoreDialogOpen] = useState(false);
    
    const addStoreFormRef = useRef<HTMLFormElement>(null);

    const storesQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null; // Use !user instead of isUserLoading
        return collection(firestore, 'stores');
    }, [firestore, user]); // Depend on user object
    
    const usersQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null; // Use !user
        return collection(firestore, 'users');
    }, [firestore, user]); // Depend on user
    
    const inventoryQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null; // Use !user
        return collection(firestore, 'inventoryItems');
    }, [firestore, user]); // Depend on user
    
    const { data: storesData, isLoading: storesLoading, error: storesError } = useCollection<Store>(storesQuery);
    const { data: usersData, isLoading: usersLoading, error: usersError } = useCollection<User>(usersQuery);
    const { data: inventoryData, isLoading: inventoryLoading, error: inventoryError } = useCollection<InventoryItem>(inventoryQuery);

    const stores = storesData || [];
    const users = usersData || [];
    const inventory = inventoryData || [];

    const isLoading = isUserLoading || storesLoading || usersLoading || inventoryLoading;

    useEffect(() => {
        if (!firestore || isUserLoading || isSeeding) return;

        const checkAndSeedData = async () => {
            setIsSeeding(true);
            const metadataRef = doc(firestore, 'metadata', 'user_setup');
            try {
                const metadataSnap = await getDoc(metadataRef);
                if (!metadataSnap.exists() || !metadataSnap.data()?.seedDataImported) {
                    toast({
                        title: "Initialisation de l'application...",
                        description: "Chargement des données de démonstration. Cela peut prendre un moment.",
                    });
                    await seedInitialData(firestore);
                    
                    const batch = writeBatch(firestore);
                    const userDocRef = doc(firestore, 'users', sessionUser.id);
                    batch.set(userDocRef, sessionUser, { merge: true });
                    batch.set(metadataRef, { adminExists: true, seedDataImported: true }, { merge: true });
                    await batch.commit();

                    toast({
                        title: "Données initiales chargées",
                        description: "L'application a été initialisée avec des données de démonstration.",
                    });
                    // The useCollection hooks will refresh data automatically.
                }
            } catch (error: any) {
                console.error("Error seeding data:", error);
                toast({
                    variant: 'destructive',
                    title: "Erreur lors de l'initialisation",
                    description: error.message || "Impossible de charger les données de démonstration.",
                });
            } finally {
                setIsSeeding(false);
            }
        };

        checkAndSeedData();
    }, [firestore, isUserLoading, isSeeding, toast, sessionUser]);
    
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

        // This deletes the user's data from Firestore, but does not delete their
        // actual authentication account, as that operation is restricted in this environment.
        // After this, the user will no longer be able to log in.
        
        // 1. Delete user document from /users
        const userDocRef = doc(firestore, 'users', userToDelete.id);
        deleteDocumentNonBlocking(userDocRef);

        // 2. Delete username lookup from /usernames, only if username exists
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

    if (isLoading && stores.length === 0) {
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
                <DashboardSkeleton />
            </main>
        </div>
      );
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
                                    const storeInventory = inventory.filter(item => item.warehouse === store.storeName);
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
                                    <div className="col-span-1 md:col-span-2 lg:col-span-3 flex flex-col items-center justify-center text-center p-10 bg-muted/30 rounded-lg border-2 border-dashed">
                                        <Building className="h-12 w-12 text-muted-foreground mb-4" />
                                        <h3 className="text-lg font-semibold">{t('adminDashboard.noWarehouses')}</h3>
                                        <p className="text-sm text-muted-foreground mt-1 max-w-sm">{t('adminDashboard.noWarehousesDesc')}</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                {t('adminDashboard.userManagement')}
                                <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
                                    <DialogTrigger asChild>
                                        <Button><PlusCircle className="mr-2 h-4 w-4" />{t('adminDashboard.addNewUser')}</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>{t('adminDashboard.addNewUser')}</DialogTitle>
                                            <CardDescription>{t('adminDashboard.userManagementDesc')}</CardDescription>
                                        </DialogHeader>
                                        <AddUserForm stores={stores} onFinished={() => setAddUserDialogOpen(false)} />
                                    </DialogContent>
                                </Dialog>
                            </CardTitle>
                            <CardDescription>{t('adminDashboard.userManagementDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>{t('login.usernameSetupLabel')}</TableHead>
                                        <TableHead>{t('login.emailLabel')}</TableHead>
                                        <TableHead>{t('adminDashboard.role')}</TableHead>
                                        <TableHead>Warehouse</TableHead>
                                        <TableHead><span className="sr-only">Actions</span></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {users.map(user => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium">{user.username}</TableCell>
                                            <TableCell>{user.email}</TableCell>
                                            <TableCell>{user.role}</TableCell>
                                            <TableCell>{user.warehouse || 'N/A'}</TableCell>
                                            <TableCell className="text-right">
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => {setSelectedUser(user); setEditUserDialogOpen(true);}}>{t('adminDashboard.editUser')}</DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className="text-destructive focus:bg-destructive/30 focus:text-destructive-foreground"
                                                            onSelect={(e) => {
                                                                e.preventDefault();
                                                                setUserToDelete(user);
                                                            }}
                                                        >
                                                            {t('adminDashboard.deleteUser')}
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {users.length === 0 && !isLoading && (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-24 text-center">{t('deliveryNote.noResults')}</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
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
