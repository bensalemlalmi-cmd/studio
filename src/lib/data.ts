import type { User, Store, InventoryItem } from '@/lib/types';
import { PlaceHolderImages } from './placeholder-images';

const users: User[] = [
  { id: 1, username: 'admin', password: '123', role: 'Admin' },
  { id: 2, username: 'magasin1', password: '123', role: 'Employé', warehouse: 'MAGASIN PIÈCES' },
  { id: 3, username: 'magasin2', password: '123', role: 'Employé', warehouse: 'MAGASIN LUBRIFIANTS' },
];

const stores: Store[] = [
  { id: 1, store_name: 'MAGASIN PIÈCES' },
  { id: 2, store_name: 'MAGASIN LUBRIFIANTS' },
];

const inventory: InventoryItem[] = [
  {
    id: 1,
    item_name: 'Filtre à huile',
    category: 'Filtres',
    ref: 'REF-001',
    barcode: `BC${Date.now() + 1}`,
    qty: 50,
    pmp: 1200.00,
    warehouse: 'MAGASIN PIÈCES',
    supplier: 'Fournisseur A',
    entry_date: new Date().toISOString(),
    image_path: PlaceHolderImages.find(p => p.id === 'item-1')?.imageUrl,
    image_hint: PlaceHolderImages.find(p => p.id === 'item-1')?.imageHint,
    min_stock: 10,
    unit: 'Pièce',
    notes: 'Filtre à huile standard pour la plupart des modèles de voitures de tourisme.'
  },
  {
    id: 2,
    item_name: 'Huile moteur 5W-30',
    category: 'Lubrifiants',
    barcode: `BC${Date.now() + 2}`,
    qty: 100,
    pmp: 4500.00,
    warehouse: 'MAGASIN LUBRIFIANTS',
    supplier: 'Fournisseur B',
    entry_date: new Date().toISOString(),
    image_path: PlaceHolderImages.find(p => p.id === 'item-2')?.imageUrl,
    image_hint: PlaceHolderImages.find(p => p.id === 'item-2')?.imageHint,
    min_stock: 20,
    unit: 'Litre',
    notes: 'Huile moteur synthétique haute performance pour moteurs essence et diesel.'
  },
  {
    id: 3,
    item_name: 'Plaquettes de frein avant',
    category: 'Freinage',
    ref: 'REF-002',
    barcode: `BC${Date.now() + 3}`,
    qty: 5,
    pmp: 3500.00,
    warehouse: 'MAGASIN PIÈCES',
    supplier: 'Fournisseur A',
    entry_date: new Date().toISOString(),
    image_path: PlaceHolderImages.find(p => p.id === 'item-4')?.imageUrl,
    image_hint: PlaceHolderImages.find(p => p.id === 'item-4')?.imageHint,
    min_stock: 15,
    unit: 'Jeu',
    notes: 'Jeu de plaquettes de frein avant, compatible avec les modèles de 2015 à 2020.'
  },
  {
    id: 4,
    item_name: 'Bougie d\'allumage',
    category: 'Moteur',
    ref: 'REF-003',
    barcode: `BC${Date.now() + 4}`,
    qty: 200,
    pmp: 500.00,
    warehouse: 'MAGASIN PIÈCES',
    supplier: 'Fournisseur C',
    entry_date: new Date().toISOString(),
    image_path: PlaceHolderImages.find(p => p.id === 'item-5')?.imageUrl,
    image_hint: PlaceHolderImages.find(p => p.id === 'item-5')?.imageHint,
    min_stock: 50,
    unit: 'Pièce',
  },
  {
    id: 5,
    item_name: 'Liquide de refroidissement',
    category: 'Lubrifiants',
    barcode: `BC${Date.now() + 5}`,
    qty: 75,
    pmp: 800.00,
    warehouse: 'MAGASIN LUBRIFIANTS',
    supplier: 'Fournisseur B',
    entry_date: new Date().toISOString(),
    image_path: PlaceHolderImages.find(p => p.id === 'item-7')?.imageUrl,
    image_hint: PlaceHolderImages.find(p => p.id === 'item-7')?.imageHint,
    min_stock: 25,
    unit: 'Litre',
    notes: 'Liquide de refroidissement longue durée, protection jusqu\'à -25°C.'
  },
  {
    id: 6,
    item_name: 'Batterie 12V 60Ah',
    category: 'Électricité',
    ref: 'REF-004',
    barcode: `BC${Date.now() + 6}`,
    qty: 25,
    pmp: 9500.00,
    warehouse: 'MAGASIN PIÈCES',
    supplier: 'Fournisseur D',
    entry_date: new Date().toISOString(),
    image_path: PlaceHolderImages.find(p => p.id === 'item-6')?.imageUrl,
    image_hint: PlaceHolderImages.find(p => p.id === 'item-6')?.imageHint,
    min_stock: 5,
    unit: 'Pièce',
    notes: 'Batterie sans entretien avec une garantie de 2 ans.'
  }
];

// Data access functions
export async function getUsers(): Promise<User[]> {
  return users;
}

export async function getUser(username: string): Promise<User | undefined> {
  return users.find(u => u.username === username);
}

export async function getStores(): Promise<Store[]> {
  return stores;
}

export async function getStoreByName(name: string): Promise<Store | undefined> {
    const normalizedName = name.replace(/-/g, ' ').toUpperCase();
    return stores.find(s => s.store_name.toUpperCase() === normalizedName);
}

export async function getInventoryByWarehouse(warehouseName: string): Promise<InventoryItem[]> {
  const normalizedName = warehouseName.replace(/-/g, ' ').toUpperCase();
  return inventory.filter(item => item.warehouse.toUpperCase() === normalizedName);
}
