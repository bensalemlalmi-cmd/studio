import type { User, Store, InventoryItem, Beneficiary, Vehicle, DeliveryNote, DeliveryNoteItem, Supplier, PurchaseOrder, Report, ConsumptionReportItem, Unit } from '@/lib/types';
import { PlaceHolderImages } from './placeholder-images';

// Use a global object to persist the in-memory database across hot reloads in development.
const g = global as typeof globalThis & {
  db?: {
    users: User[];
    stores: Store[];
    beneficiaries: Beneficiary[];
    vehicles: Vehicle[];
    suppliers: Supplier[];
    units: Unit[];
    inventory: InventoryItem[];
    deliveryNotes: DeliveryNote[];
    purchaseOrders: PurchaseOrder[];
  }
};

const db = g.db || {
  users: [
    { id: 1, username: 'admin', password: '123', role: 'Admin' },
    { id: 2, username: 'magasin1', password: '123', role: 'Employé', warehouse: 'MAGASIN PIÈCES' },
    { id: 3, username: 'magasin2', password: '123', role: 'Employé', warehouse: 'MAGASIN LUBRIFIANTS' },
  ],
  stores: [
    { id: 1, store_name: 'MAGASIN PIÈCES' },
    { id: 2, store_name: 'MAGASIN LUBRIFIANTS' },
  ],
  beneficiaries: [
      { id: 1, name: 'Atelier.stp' },
      { id: 2, name: 'Laghouat.stp' },
      { id: 3, name: 'sidi makhlouf' },
  ],
  vehicles: [
      { id: 1, registrationNumber: '00213.309.03', type: 'Nissan' },
      { id: 2, registrationNumber: '12345.111.16', type: 'Toyota' },
  ],
  suppliers: [
      { id: 1, name: 'Fournisseur A' },
      { id: 2, name: 'Fournisseur B' },
      { id: 3, name: 'Fournisseur C' },
      { id: 4, name: 'Fournisseur D' },
  ],
  units: [
      { id: 1, name: 'Pièce' },
      { id: 2, name: 'Kg' },
      { id: 3, name: 'Litre' },
      { id: 4, name: 'Mètre' },
      { id: 5, name: 'Jeu' },
  ],
  inventory: [
    {
      id: 1,
      item_name: 'Filtre à huile',
      category: 'Filtres',
      ref: 'REF-001',
      barcode: 'BC1721051300001',
      qty: 50,
      pmp: 1200.00,
      warehouse: 'MAGASIN PIÈCES',
      supplier: 'Fournisseur A',
      entry_date: '2024-07-15T12:00:00.000Z',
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
      barcode: 'BC1721051300002',
      qty: 100,
      pmp: 4500.00,
      warehouse: 'MAGASIN LUBRIFIANTS',
      supplier: 'Fournisseur B',
      entry_date: '2024-07-15T12:00:00.000Z',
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
      barcode: 'BC1721051300003',
      qty: 5,
      pmp: 3500.00,
      warehouse: 'MAGASIN PIÈCES',
      supplier: 'Fournisseur A',
      entry_date: '2024-07-15T12:00:00.000Z',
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
      barcode: 'BC1721051300004',
      qty: 200,
      pmp: 500.00,
      warehouse: 'MAGASIN PIÈCES',
      supplier: 'Fournisseur C',
      entry_date: '2024-07-15T12:00:00.000Z',
      image_path: PlaceHolderImages.find(p => p.id === 'item-5')?.imageUrl,
      image_hint: PlaceHolderImages.find(p => p.id === 'item-5')?.imageHint,
      min_stock: 50,
      unit: 'Pièce',
    },
    {
      id: 5,
      item_name: 'Liquide de refroidissement',
      category: 'Lubrifiants',
      barcode: 'BC1721051300005',
      qty: 75,
      pmp: 800.00,
      warehouse: 'MAGASIN LUBRIFIANTS',
      supplier: 'Fournisseur B',
      entry_date: '2024-07-15T12:00:00.000Z',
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
      barcode: 'BC1721051300006',
      qty: 25,
      pmp: 9500.00,
      warehouse: 'MAGASIN PIÈCES',
      supplier: 'Fournisseur D',
      entry_date: '2024-07-15T12:00:00.000Z',
      image_path: PlaceHolderImages.find(p => p.id === 'item-6')?.imageUrl,
      image_hint: PlaceHolderImages.find(p => p.id === 'item-6')?.imageHint,
      min_stock: 5,
      unit: 'Pièce',
      notes: 'Batterie sans entretien avec une garantie de 2 ans.'
    }
  ],
  deliveryNotes: [],
  purchaseOrders: [],
};

// Ensure db is preserved across hot reloads in development
if (process.env.NODE_ENV === 'development') {
    if (!g.db) {
        g.db = db;
    }
}


export async function getLastConsumptionDate(itemId: number, vehicleRegistration: string): Promise<Date | null> {
    const sortedNotes = [...(g.db?.deliveryNotes || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    for (const note of sortedNotes) {
        for (const item of note.items) {
            if (item.inventoryItem.id === itemId && item.vehicleRegistration === vehicleRegistration) {
                return note.date;
            }
        }
    }
    return null;
}

export async function getUsers(): Promise<User[]> {
  return g.db?.users || [];
}

export async function getUser(username: string): Promise<User | undefined> {
  return g.db?.users.find(u => u.username === username);
}

export async function getStores(): Promise<Store[]> {
  return g.db?.stores || [];
}

export async function getStoreByName(name: string): Promise<Store | undefined> {
    const decodedName = decodeURIComponent(name);
    const normalizedName = decodedName.replace(/-/g, ' ').toUpperCase();
    return g.db?.stores.find(s => s.store_name.toUpperCase() === normalizedName);
}

export async function getInventoryByWarehouse(warehouseName: string): Promise<InventoryItem[]> {
  const decodedWarehouseName = decodeURIComponent(warehouseName);
  const normalizedName = decodedWarehouseName.replace(/-/g, ' ').toUpperCase();
  return (g.db?.inventory || []).filter(item => item.warehouse.toUpperCase() === normalizedName);
}

export async function getBeneficiaries(): Promise<Beneficiary[]> {
  return g.db?.beneficiaries || [];
}

export async function getVehicles(): Promise<Vehicle[]> {
    return g.db?.vehicles || [];
}

export async function getSuppliers(): Promise<Supplier[]> {
    return g.db?.suppliers || [];
}

export async function getUnits(): Promise<Unit[]> {
    return g.db?.units || [];
}

const getNextIdForYear = () => {
    const allNotes = [...(g.db?.deliveryNotes || []), ...(g.db?.purchaseOrders || [])];
    const year = new Date().getFullYear().toString().slice(-2);
    const currentYearNotes = allNotes.filter(note => note.id.endsWith(`/${year}`));

    let maxId = 0;
    if (currentYearNotes.length > 0) {
        maxId = Math.max(
            ...currentYearNotes.map(note => {
                const idPart = note.id.split('/')[0];
                const num = parseInt(idPart, 10);
                return isNaN(num) ? 0 : num;
            })
        );
    }
    return `${(maxId + 1).toString().padStart(2, '0')}/${year}`;
}

export async function getNextDeliveryNoteNumber(): Promise<string> {
    return getNextIdForYear();
}

export async function getNextPurchaseOrderNumber(): Promise<string> {
    return getNextIdForYear();
}

export async function isVehicleUsed(vehicleId: number): Promise<boolean> {
    const vehicle = g.db?.vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return false;

    const vehicleRegString = `${vehicle.registrationNumber} - ${vehicle.type}`;

    for (const note of (g.db?.deliveryNotes || [])) {
        for (const item of note.items) {
            if (item.vehicleRegistration === vehicleRegString) {
                return true;
            }
        }
    }
    return false;
}

export async function isUnitUsed(unitId: number): Promise<boolean> {
    const unit = g.db?.units.find(u => u.id === unitId);
    if (!unit) return false;

    return (g.db?.inventory || []).some(item => item.unit === unit.name);
}

export async function getDeliveryNotes(): Promise<DeliveryNote[]> {
    return g.db?.deliveryNotes || [];
}

export async function getDeliveryNoteById(id: string): Promise<DeliveryNote | undefined> {
    return (g.db?.deliveryNotes || []).find(note => note.id === id);
}

export async function getPurchaseOrders(): Promise<PurchaseOrder[]> {
    return g.db?.purchaseOrders || [];
}

export async function getPendingPurchaseOrders(warehouseId: string): Promise<PurchaseOrder[]> {
    const normalizedId = warehouseId.toLowerCase().replace(/ /g, '-');
    return (g.db?.purchaseOrders || []).filter(po => po.warehouseId === normalizedId && po.status === 'pending');
}

export async function getStockAnalysis(warehouseName: string): Promise<{
    mostConsumed: (InventoryItem & { consumption: number })[];
    lowStock: InventoryItem[];
    outOfStock: InventoryItem[];
}> {
    const warehouseSlug = warehouseName.toLowerCase().replace(/ /g, '-');
    const warehouseInventory = (g.db?.inventory || []).filter(item => item.warehouse.toLowerCase().replace(/ /g, '-') === warehouseSlug);

    const consumptionMap = new Map<number, number>();
    (g.db?.deliveryNotes || []).forEach(note => {
        note.items.forEach(item => {
            if (item.inventoryItem.warehouse.toLowerCase().replace(/ /g, '-') === warehouseSlug) {
                const currentConsumption = consumptionMap.get(item.inventoryItem.id) || 0;
                consumptionMap.set(item.inventoryItem.id, currentConsumption + item.quantity);
            }
        });
    });

    const inventoryWithConsumption = warehouseInventory.map(item => ({
        ...item,
        consumption: consumptionMap.get(item.id) || 0,
    }));

    const mostConsumed = [...inventoryWithConsumption]
        .filter(item => item.consumption > 0)
        .sort((a, b) => b.consumption - a.consumption);

    const lowStock = warehouseInventory.filter(item => item.qty > 0 && item.qty <= item.min_stock);

    const outOfStock = warehouseInventory.filter(item => item.qty === 0);

    return { mostConsumed, lowStock, outOfStock };
}


export async function addUser(data: Omit<User, 'id'>): Promise<User> {
    if (!g.db) throw new Error("Database not initialized");
    const newUser: User = {
        id: g.db.users.length > 0 ? Math.max(...g.db.users.map(u => u.id)) + 1 : 1,
        ...data,
    };
    g.db.users.push(newUser);
    return newUser;
}

export async function editUser(userId: number, data: Partial<Omit<User, 'id'>>): Promise<User | null> {
    if (!g.db) return null;
    const userIndex = g.db.users.findIndex(u => u.id === userId);
    if (userIndex > -1) {
        const oldUser = g.db.users[userIndex];
        g.db.users[userIndex] = { ...oldUser, ...data } as User;
        return g.db.users[userIndex];
    }
    return null;
}

export async function deleteUser(userId: number): Promise<{ success: boolean }> {
    if (!g.db) return { success: false };
    const initialLength = g.db.users.length;
    g.db.users = g.db.users.filter(u => u.id !== userId);
    return { success: g.db.users.length < initialLength };
}

export async function addStore(storeName: string): Promise<Store> {
    if (!g.db) throw new Error("Database not initialized");
    const newStore: Store = {
        id: g.db.stores.length > 0 ? Math.max(...g.db.stores.map(s => s.id)) + 1 : 1,
        store_name: storeName.toUpperCase(),
    };
    g.db.stores.push(newStore);
    return newStore;
}

export async function deleteStore(storeId: number): Promise<{ success: boolean }> {
    if (!g.db) return { success: false };
    const storeToDelete = g.db.stores.find(s => s.id === storeId);
    if (!storeToDelete) return { success: false };

    g.db.stores = g.db.stores.filter(s => s.id !== storeId);

    g.db.users = g.db.users.map(u => {
        if (u.warehouse === storeToDelete.store_name) {
            return { ...u, warehouse: undefined };
        }
        return u;
    });

    return { success: true };
}

export async function addInventoryItem(item: Omit<InventoryItem, 'id' | 'entry_date'>): Promise<InventoryItem> {
    if (!g.db) throw new Error("Database not initialized");
    const newItem: InventoryItem = {
        id: g.db.inventory.length > 0 ? Math.max(...g.db.inventory.map(i => i.id)) + 1 : 1,
        ...item,
        entry_date: new Date().toISOString(),
    };
    g.db.inventory.push(newItem);
    return newItem;
}

export async function addMultipleInventoryItems(items: Omit<InventoryItem, 'id' | 'entry_date' | 'warehouse'>[], warehouseName: string): Promise<InventoryItem[]> {
    if (!g.db) throw new Error("Database not initialized");
    const newItems: InventoryItem[] = [];
    let currentMaxId = g.db.inventory.length > 0 ? Math.max(...g.db.inventory.map(i => i.id)) : 0;

    for (const item of items) {
        currentMaxId++;
        const newItem: InventoryItem = {
            ...item,
            id: currentMaxId,
            entry_date: new Date().toISOString(),
            warehouse: warehouseName,
        };
        g.db.inventory.push(newItem);
        newItems.push(newItem);
    }

    return newItems;
}

export async function updateInventoryItem(id: number, data: Partial<InventoryItem> & { new_stock_price?: number }): Promise<InventoryItem | null> {
    if (!g.db) return null;
    const itemIndex = g.db.inventory.findIndex(i => i.id === id);
    if (itemIndex > -1) {
        const oldItem = g.db.inventory[itemIndex];
        const { new_stock_price, ...restOfData } = data;

        if (restOfData.qty !== undefined && new_stock_price !== undefined && new_stock_price > 0 && restOfData.qty > oldItem.qty) {
            const oldQty = oldItem.qty;
            const oldPmp = oldItem.pmp;
            const newQtyAdded = restOfData.qty - oldQty;
            const newTotalQty = restOfData.qty;

            const newPmp = newTotalQty > 0 
                ? (oldQty * oldPmp + newQtyAdded * new_stock_price) / newTotalQty
                : new_stock_price;
            
            g.db.inventory[itemIndex] = { ...oldItem, ...restOfData, pmp: newPmp, entry_date: new Date().toISOString() };
        } 
        else {
             g.db.inventory[itemIndex] = { ...oldItem, ...restOfData };
        }

        return g.db.inventory[itemIndex];
    }
    return null;
}

export async function deleteInventoryItem(id: number): Promise<{ success: boolean }> {
    if (!g.db) return { success: false };
    const initialLength = g.db.inventory.length;
    g.db.inventory = g.db.inventory.filter(i => i.id !== id);
    return { success: g.db.inventory.length < initialLength };
}

export async function addBeneficiary(name: string): Promise<Beneficiary> {
    if (!g.db) throw new Error("Database not initialized");
    const newBeneficiary: Beneficiary = {
        id: g.db.beneficiaries.length > 0 ? Math.max(...g.db.beneficiaries.map(b => b.id)) + 1 : 1,
        name,
    };
    g.db.beneficiaries.push(newBeneficiary);
    return newBeneficiary;
}

export async function deleteBeneficiary(id: number): Promise<{ success: boolean }> {
    if (!g.db) return { success: false };
    const initialLength = g.db.beneficiaries.length;
    g.db.beneficiaries = g.db.beneficiaries.filter(b => b.id !== id);
    return { success: g.db.beneficiaries.length < initialLength };
}

export async function addVehicle(data: {registrationNumber: string, type: string}): Promise<Vehicle> {
    if (!g.db) throw new Error("Database not initialized");
    const newVehicle: Vehicle = {
        id: g.db.vehicles.length > 0 ? Math.max(...g.db.vehicles.map(v => v.id)) + 1 : 1,
        registrationNumber: data.registrationNumber,
        type: data.type,
    };
    g.db.vehicles.push(newVehicle);
    return newVehicle;
}

export async function deleteVehicle(id: number): Promise<{ success: boolean; message?: string }> {
    if (!g.db) return { success: false, message: "Database not initialized" };
    const used = await isVehicleUsed(id);
    if (used) {
        return { success: false, message: 'Cannot delete a vehicle that is linked to a delivery note.' };
    }

    const initialLength = g.db.vehicles.length;
    g.db.vehicles = g.db.vehicles.filter(v => v.id !== id);
    const success = g.db.vehicles.length < initialLength;

    if (!success) {
        return { success: false, message: 'Vehicle not found.' };
    }
    return { success: true, message: 'Vehicle deleted successfully!' };
}

export async function addSupplier(name: string): Promise<Supplier> {
    if (!g.db) throw new Error("Database not initialized");
    const newSupplier: Supplier = {
        id: g.db.suppliers.length > 0 ? Math.max(...g.db.suppliers.map(s => s.id)) + 1 : 1,
        name,
    };
    g.db.suppliers.push(newSupplier);
    return newSupplier;
}

export async function deleteSupplier(id: number): Promise<{ success: boolean }> {
    if (!g.db) return { success: false };
    const initialLength = g.db.suppliers.length;
    g.db.suppliers = g.db.suppliers.filter(s => s.id !== id);
    return { success: g.db.suppliers.length < initialLength };
}

export async function addUnit(name: string): Promise<Unit> {
    if (!g.db) throw new Error("Database not initialized");
    const newUnit: Unit = {
        id: g.db.units.length > 0 ? Math.max(...g.db.units.map(u => u.id)) + 1 : 1,
        name,
    };
    g.db.units.push(newUnit);
    return newUnit;
}

export async function deleteUnit(id: number): Promise<{ success: boolean; message?: string }> {
    if (!g.db) return { success: false, message: "Database not initialized" };
    const used = await isUnitUsed(id);
    if (used) {
        return { success: false, message: 'Cannot delete a unit that is in use by an inventory item.' };
    }

    const initialLength = g.db.units.length;
    g.db.units = g.db.units.filter(u => u.id !== id);
    const success = g.db.units.length < initialLength;

    if (!success) {
        return { success: false, message: 'Unit not found.' };
    }
    return { success: true, message: 'Unit deleted successfully!' };
}

export async function saveDeliveryNote(noteData: DeliveryNote): Promise<DeliveryNote> {
    if (!g.db) throw new Error("Database not initialized");
    if (g.db.deliveryNotes.find(note => note.id === noteData.id)) {
        throw new Error('A delivery note with this ID already exists.');
    }
    
    g.db.deliveryNotes.push(noteData);

    for (const item of noteData.items) {
        const inventoryItem = g.db.inventory.find(i => i.id === item.inventoryItem.id);
        if (inventoryItem) {
            inventoryItem.qty = Math.max(0, inventoryItem.qty - item.quantity);
        }
    }
    
    return noteData;
}

export async function updateDeliveryNote(id: string, noteData: DeliveryNote): Promise<DeliveryNote | null> {
    if (!g.db) return null;
    const noteIndex = g.db.deliveryNotes.findIndex(note => note.id === id);
    if (noteIndex === -1) {
        return null; // Note not found
    }
    const originalNote = g.db.deliveryNotes[noteIndex];

    const stockSnapshot = new Map<number, number>();
    const allItemIds = new Set([...originalNote.items.map(i => i.inventoryItem.id), ...noteData.items.map(i => i.inventoryItem.id)]);
    
    allItemIds.forEach(itemId => {
        const invItem = g.db?.inventory.find(i => i.id === itemId);
        if (invItem) {
            stockSnapshot.set(itemId, invItem.qty);
        }
    });

    try {
        if (!g.db) throw new Error("Database not initialized");
        for (const item of originalNote.items) {
            const inventoryItem = g.db.inventory.find(i => i.id === item.inventoryItem.id);
            if (inventoryItem) {
                inventoryItem.qty += item.quantity;
            }
        }

        for (const item of noteData.items) {
            const inventoryItem = g.db.inventory.find(i => i.id === item.inventoryItem.id);
            if (inventoryItem) {
                if (inventoryItem.qty < item.quantity) {
                    throw new Error(`Stock insuffisant pour ${inventoryItem.item_name}. Disponible: ${inventoryItem.qty}, Requis: ${item.quantity}`);
                }
                inventoryItem.qty -= item.quantity;
            }
        }

        g.db.deliveryNotes[noteIndex] = noteData;

        return g.db.deliveryNotes[noteIndex];

    } catch (error) {
        stockSnapshot.forEach((originalQty, itemId) => {
            const invItem = g.db?.inventory.find(i => i.id === itemId);
            if (invItem) {
                invItem.qty = originalQty;
            }
        });
        throw error;
    }
}


export async function savePurchaseOrder(orderData: Omit<PurchaseOrder, 'status'>): Promise<PurchaseOrder> {
    if (!g.db) throw new Error("Database not initialized");
    const orderWithStatus: PurchaseOrder = {
        ...orderData,
        status: 'pending'
    };
    
    const existingOrderIndex = g.db.purchaseOrders.findIndex(order => order.id === orderData.id);

    if (existingOrderIndex > -1) {
        g.db.purchaseOrders[existingOrderIndex] = {
            ...g.db.purchaseOrders[existingOrderIndex],
            ...orderWithStatus,
        };
        return g.db.purchaseOrders[existingOrderIndex];
    } else {
        g.db.purchaseOrders.push(orderWithStatus);
        return orderWithStatus;
    }
}

export async function getConsumptionReport(options: {
  startDate: Date;
  endDate: Date;
  warehouseName: string;
  filterType: 'vehicle' | 'item' | 'warehouse' | 'beneficiary';
  filterValue?: string;
}): Promise<Omit<Report, 'warehouseName'>> {
    if (!g.db) throw new Error("Database not initialized");
  const { startDate, endDate, warehouseName, filterType, filterValue } = options;

  const reportItems: ConsumptionReportItem[] = [];

  const startOfDay = new Date(startDate);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(endDate);
  endOfDay.setHours(23, 59, 59, 999);

  const notesInDateRange = g.db.deliveryNotes.filter(note => {
    const noteDate = new Date(note.date);
    return noteDate >= startOfDay && noteDate <= endOfDay;
  });
  
  for (const note of notesInDateRange) {
    if (note.warehouseId !== warehouseName) {
        continue;
    }
      
    for (const consumedItem of note.items) {
      let match = false;
      switch (filterType) {
        case 'warehouse':
          match = true;
          break;
        case 'vehicle':
          match = consumedItem.vehicleRegistration.startsWith(filterValue || '');
          break;
        case 'item':
          match = consumedItem.inventoryItem.id === Number(filterValue);
          break;
        case 'beneficiary':
          match = note.beneficiary === filterValue;
          break;
      }
      
      if (match) {
        reportItems.push({
          itemName: consumedItem.inventoryItem.item_name,
          category: consumedItem.inventoryItem.category,
          quantity: consumedItem.quantity,
          price: consumedItem.inventoryItem.pmp,
          totalPrice: consumedItem.quantity * consumedItem.inventoryItem.pmp,
          unit: consumedItem.inventoryItem.unit,
          deliveryNoteId: note.id,
          deliveryNoteDate: note.date,
          vehicleRegistration: consumedItem.vehicleRegistration,
          beneficiary: note.beneficiary,
        });
      }
    }
  }

  const totalConsumptionValue = reportItems.reduce((sum, item) => sum + item.totalPrice, 0);

  let filterDisplayValue = '';
  if (filterType === 'item' && filterValue) {
      const item = g.db.inventory.find(i => i.id === Number(filterValue));
      filterDisplayValue = item?.item_name || `ID: ${filterValue}`;
  } else {
      filterDisplayValue = filterValue || warehouseName.replace(/-/g, ' ').toUpperCase();
  }


  return {
    startDate,
    endDate,
    filter: {
        type: filterType,
        value: filterDisplayValue,
    },
    items: reportItems,
    totalConsumptionValue,
  };
}
