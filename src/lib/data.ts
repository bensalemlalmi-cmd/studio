import type { User, Store, InventoryItem, Beneficiary, Vehicle, DeliveryNote, DeliveryNoteItem, Supplier, PurchaseOrder, Report, ConsumptionReportItem, Unit } from '@/lib/types';
import { PlaceHolderImages } from './placeholder-images';

let users: User[] = [
  { id: 1, username: 'admin', password: '123', role: 'Admin' },
  { id: 2, username: 'magasin1', password: '123', role: 'Employé', warehouse: 'MAGASIN PIÈCES' },
  { id: 3, username: 'magasin2', password: '123', role: 'Employé', warehouse: 'MAGASIN LUBRIFIANTS' },
];

let stores: Store[] = [
  { id: 1, store_name: 'MAGASIN PIÈCES' },
  { id: 2, store_name: 'MAGASIN LUBRIFIANTS' },
];

let beneficiaries: Beneficiary[] = [
    { id: 1, name: 'Atelier.stp' },
    { id: 2, name: 'Laghouat.stp' },
    { id: 3, name: 'sidi makhlouf' },
];

let vehicles: Vehicle[] = [
    { id: 1, registrationNumber: '00213.309.03', type: 'Nissan' },
    { id: 2, registrationNumber: '12345.111.16', type: 'Toyota' },
];

let suppliers: Supplier[] = [
    { id: 1, name: 'Fournisseur A' },
    { id: 2, name: 'Fournisseur B' },
    { id: 3, name: 'Fournisseur C' },
    { id: 4, name: 'Fournisseur D' },
];

let units: Unit[] = [
    { id: 1, name: 'Pièce' },
    { id: 2, name: 'Kg' },
    { id: 3, name: 'Litre' },
    { id: 4, name: 'Mètre' },
    { id: 5, name: 'Jeu' },
];

let inventory: InventoryItem[] = [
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
];

let deliveryNotes: DeliveryNote[] = [];
let nextDeliveryNoteId = 1;

let purchaseOrders: PurchaseOrder[] = [];
let nextPurchaseOrderId = 1;


export async function getLastConsumptionDate(itemId: number, vehicleRegistration: string): Promise<Date | null> {
    // Sort notes by date descending to find the most recent one first
    const sortedNotes = [...deliveryNotes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    for (const note of sortedNotes) {
        for (const item of note.items) {
            if (item.inventoryItem.id === itemId && item.vehicleRegistration === vehicleRegistration) {
                return note.date; // Found the last consumption, return the date
            }
        }
    }

    return null; // No consumption record found
}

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
    const decodedName = decodeURIComponent(name);
    const normalizedName = decodedName.replace(/-/g, ' ').toUpperCase();
    return stores.find(s => s.store_name.toUpperCase() === normalizedName);
}

export async function getInventoryByWarehouse(warehouseName: string): Promise<InventoryItem[]> {
  const decodedWarehouseName = decodeURIComponent(warehouseName);
  const normalizedName = decodedWarehouseName.replace(/-/g, ' ').toUpperCase();
  return inventory.filter(item => item.warehouse.toUpperCase() === normalizedName);
}

export async function getBeneficiaries(): Promise<Beneficiary[]> {
  return beneficiaries;
}

export async function getVehicles(): Promise<Vehicle[]> {
    return vehicles;
}

export async function getSuppliers(): Promise<Supplier[]> {
    return suppliers;
}

export async function getUnits(): Promise<Unit[]> {
    return units;
}

export async function getNextDeliveryNoteNumber(): Promise<string> {
    const year = new Date().getFullYear().toString().slice(-2);
    // In a real app, this would be a transaction-safe sequence.
    return `${nextDeliveryNoteId.toString().padStart(2, '0')}/${year}`;
}

export async function getNextPurchaseOrderNumber(): Promise<string> {
    const year = new Date().getFullYear().toString().slice(-2);
    return `${nextPurchaseOrderId.toString().padStart(2, '0')}/${year}`;
}

export async function isVehicleUsed(vehicleId: number): Promise<boolean> {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return false;

    // The vehicle registration is stored as "REG - TYPE" in the delivery note
    const vehicleRegString = `${vehicle.registrationNumber} - ${vehicle.type}`;

    for (const note of deliveryNotes) {
        for (const item of note.items) {
            if (item.vehicleRegistration === vehicleRegString) {
                return true;
            }
        }
    }
    return false;
}

export async function isUnitUsed(unitId: number): Promise<boolean> {
    const unit = units.find(u => u.id === unitId);
    if (!unit) return false;

    return inventory.some(item => item.unit === unit.name);
}

export async function getDeliveryNotes(): Promise<DeliveryNote[]> {
    return deliveryNotes;
}

export async function getDeliveryNoteById(id: string): Promise<DeliveryNote | undefined> {
    return deliveryNotes.find(note => note.id === id);
}

export async function getPurchaseOrders(): Promise<PurchaseOrder[]> {
    return purchaseOrders;
}

export async function getPendingPurchaseOrders(warehouseId: string): Promise<PurchaseOrder[]> {
    const normalizedId = warehouseId.toLowerCase().replace(/ /g, '-');
    return purchaseOrders.filter(po => po.warehouseId === normalizedId && po.status === 'pending');
}

export async function getStockAnalysis(warehouseName: string): Promise<{
    mostConsumed: (InventoryItem & { consumption: number })[];
    lowStock: InventoryItem[];
    outOfStock: InventoryItem[];
}> {
    const warehouseSlug = warehouseName.toLowerCase().replace(/ /g, '-');
    const warehouseInventory = inventory.filter(item => item.warehouse.toLowerCase().replace(/ /g, '-') === warehouseSlug);

    // Calculate consumption
    const consumptionMap = new Map<number, number>();
    deliveryNotes.forEach(note => {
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

    // Most consumed
    const mostConsumed = [...inventoryWithConsumption]
        .filter(item => item.consumption > 0)
        .sort((a, b) => b.consumption - a.consumption);

    // Low stock
    const lowStock = warehouseInventory.filter(item => item.qty > 0 && item.qty <= item.min_stock);

    // Out of stock
    const outOfStock = warehouseInventory.filter(item => item.qty === 0);

    return { mostConsumed, lowStock, outOfStock };
}


// Data mutation functions (mock implementation)
export async function addUser(data: Omit<User, 'id'>): Promise<User> {
    const newUser: User = {
        id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
        username: data.username,
        password: data.password,
        role: data.role,
        warehouse: data.warehouse,
    };
    users.push(newUser);
    return newUser;
}

export async function editUser(userId: number, data: Partial<Omit<User, 'id'>>): Promise<User | null> {
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex > -1) {
        const oldUser = users[userIndex];
        users[userIndex] = { ...oldUser, ...data } as User;
        return users[userIndex];
    }
    return null;
}

export async function deleteUser(userId: number): Promise<{ success: boolean }> {
    const initialLength = users.length;
    users = users.filter(u => u.id !== userId);
    return { success: users.length < initialLength };
}

export async function addStore(storeName: string): Promise<Store> {
    const newStore: Store = {
        id: stores.length > 0 ? Math.max(...stores.map(s => s.id)) + 1 : 1,
        store_name: storeName.toUpperCase(),
    };
    stores.push(newStore);
    return newStore;
}

export async function deleteStore(storeId: number): Promise<{ success: boolean }> {
    const storeToDelete = stores.find(s => s.id === storeId);
    if (!storeToDelete) return { success: false };

    stores = stores.filter(s => s.id !== storeId);

    // Unassign users from the deleted warehouse
    users = users.map(u => {
        if (u.warehouse === storeToDelete.store_name) {
            return { ...u, warehouse: undefined };
        }
        return u;
    });

    return { success: true };
}

export async function addInventoryItem(item: Omit<InventoryItem, 'id' | 'entry_date'>): Promise<InventoryItem> {
    const newItem: InventoryItem = {
        id: inventory.length > 0 ? Math.max(...inventory.map(i => i.id)) + 1 : 1,
        ...item,
        entry_date: new Date().toISOString(),
    };
    inventory.push(newItem);
    return newItem;
}

export async function addMultipleInventoryItems(items: Omit<InventoryItem, 'id' | 'entry_date' | 'warehouse'>[], warehouseName: string): Promise<InventoryItem[]> {
    const newItems: InventoryItem[] = [];
    let currentMaxId = inventory.length > 0 ? Math.max(...inventory.map(i => i.id)) : 0;

    for (const item of items) {
        currentMaxId++;
        const newItem: InventoryItem = {
            ...item,
            id: currentMaxId,
            entry_date: new Date().toISOString(),
            warehouse: warehouseName,
        };
        inventory.push(newItem);
        newItems.push(newItem);
    }

    return newItems;
}

export async function updateInventoryItem(id: number, data: Partial<InventoryItem> & { new_stock_price?: number }): Promise<InventoryItem | null> {
    const itemIndex = inventory.findIndex(i => i.id === id);
    if (itemIndex > -1) {
        const oldItem = inventory[itemIndex];
        const { new_stock_price, ...restOfData } = data;

        // Case 1: Stock Addition (quantity increases)
        if (restOfData.qty !== undefined && new_stock_price !== undefined && new_stock_price > 0 && restOfData.qty > oldItem.qty) {
            const oldQty = oldItem.qty;
            const oldPmp = oldItem.pmp;
            const newQtyAdded = restOfData.qty - oldQty;
            const newTotalQty = restOfData.qty;

            const newPmp = newTotalQty > 0 
                ? (oldQty * oldPmp + newQtyAdded * new_stock_price) / newTotalQty
                : new_stock_price;
            
            inventory[itemIndex] = { ...oldItem, ...restOfData, pmp: newPmp, entry_date: new Date().toISOString() };
        } 
        // Case 2: Regular Edit (no stock addition or no new price provided)
        else {
             inventory[itemIndex] = { ...oldItem, ...restOfData };
        }

        return inventory[itemIndex];
    }
    return null;
}

export async function deleteInventoryItem(id: number): Promise<{ success: boolean }> {
    const initialLength = inventory.length;
    inventory = inventory.filter(i => i.id !== id);
    return { success: inventory.length < initialLength };
}

export async function addBeneficiary(name: string): Promise<Beneficiary> {
    const newBeneficiary: Beneficiary = {
        id: beneficiaries.length > 0 ? Math.max(...beneficiaries.map(b => b.id)) + 1 : 1,
        name,
    };
    beneficiaries.push(newBeneficiary);
    return newBeneficiary;
}

export async function deleteBeneficiary(id: number): Promise<{ success: boolean }> {
    const initialLength = beneficiaries.length;
    beneficiaries = beneficiaries.filter(b => b.id !== id);
    return { success: beneficiaries.length < initialLength };
}

export async function addVehicle(data: {registrationNumber: string, type: string}): Promise<Vehicle> {
    const newVehicle: Vehicle = {
        id: vehicles.length > 0 ? Math.max(...vehicles.map(v => v.id)) + 1 : 1,
        registrationNumber: data.registrationNumber,
        type: data.type,
    };
    vehicles.push(newVehicle);
    return newVehicle;
}

export async function deleteVehicle(id: number): Promise<{ success: boolean; message?: string }> {
    const used = await isVehicleUsed(id);
    if (used) {
        return { success: false, message: 'Cannot delete a vehicle that is linked to a delivery note.' };
    }

    const initialLength = vehicles.length;
    vehicles = vehicles.filter(v => v.id !== id);
    const success = vehicles.length < initialLength;

    if (!success) {
        return { success: false, message: 'Vehicle not found.' };
    }
    return { success: true, message: 'Vehicle deleted successfully!' };
}

export async function addSupplier(name: string): Promise<Supplier> {
    const newSupplier: Supplier = {
        id: suppliers.length > 0 ? Math.max(...suppliers.map(s => s.id)) + 1 : 1,
        name,
    };
    suppliers.push(newSupplier);
    return newSupplier;
}

export async function deleteSupplier(id: number): Promise<{ success: boolean }> {
    // In a real app, check if supplier is used in any purchase orders
    const initialLength = suppliers.length;
    suppliers = suppliers.filter(s => s.id !== id);
    return { success: suppliers.length < initialLength };
}

export async function addUnit(name: string): Promise<Unit> {
    const newUnit: Unit = {
        id: units.length > 0 ? Math.max(...units.map(u => u.id)) + 1 : 1,
        name,
    };
    units.push(newUnit);
    return newUnit;
}

export async function deleteUnit(id: number): Promise<{ success: boolean; message?: string }> {
    const used = await isUnitUsed(id);
    if (used) {
        return { success: false, message: 'Cannot delete a unit that is in use by an inventory item.' };
    }

    const initialLength = units.length;
    units = units.filter(u => u.id !== id);
    const success = units.length < initialLength;

    if (!success) {
        return { success: false, message: 'Unit not found.' };
    }
    return { success: true, message: 'Unit deleted successfully!' };
}

export async function saveDeliveryNote(noteData: DeliveryNote): Promise<DeliveryNote> {
    // In a real app, you'd have DB constraints for ID uniqueness.
    if (deliveryNotes.find(note => note.id === noteData.id)) {
        throw new Error('A delivery note with this ID already exists.');
    }
    
    deliveryNotes.push(noteData);
    nextDeliveryNoteId++; // Increment for the next one

    // Decrease stock for each item
    for (const item of noteData.items) {
        const inventoryItem = inventory.find(i => i.id === item.inventoryItem.id);
        if (inventoryItem) {
            // Ensure stock doesn't go negative
            inventoryItem.qty = Math.max(0, inventoryItem.qty - item.quantity);
        }
    }
    
    return noteData;
}

export async function updateDeliveryNote(id: string, noteData: DeliveryNote): Promise<DeliveryNote | null> {
    const noteIndex = deliveryNotes.findIndex(note => note.id === id);
    if (noteIndex === -1) {
        return null; // Note not found
    }
    const originalNote = deliveryNotes[noteIndex];

    // Create a snapshot of current stock levels in case we need to roll back
    const stockSnapshot = new Map<number, number>();
    const allItemIds = new Set([...originalNote.items.map(i => i.inventoryItem.id), ...noteData.items.map(i => i.inventoryItem.id)]);
    
    allItemIds.forEach(itemId => {
        const invItem = inventory.find(i => i.id === itemId);
        if (invItem) {
            stockSnapshot.set(itemId, invItem.qty);
        }
    });

    try {
        // Step 1: Revert stock changes from the original note
        for (const item of originalNote.items) {
            const inventoryItem = inventory.find(i => i.id === item.inventoryItem.id);
            if (inventoryItem) {
                inventoryItem.qty += item.quantity;
            }
        }

        // Step 2: Apply stock changes for the new note data
        for (const item of noteData.items) {
            const inventoryItem = inventory.find(i => i.id === item.inventoryItem.id);
            if (inventoryItem) {
                if (inventoryItem.qty < item.quantity) {
                    throw new Error(`Stock insuffisant pour ${inventoryItem.item_name}. Disponible: ${inventoryItem.qty}, Requis: ${item.quantity}`);
                }
                inventoryItem.qty -= item.quantity;
            }
        }

        // Step 3: Replace the old note with the new data
        deliveryNotes[noteIndex] = noteData;

        return deliveryNotes[noteIndex];

    } catch (error) {
        // Rollback stock quantities to their original state before the try block
        stockSnapshot.forEach((originalQty, itemId) => {
            const invItem = inventory.find(i => i.id === itemId);
            if (invItem) {
                invItem.qty = originalQty;
            }
        });
        // Re-throw the error to be caught by the server action
        throw error;
    }
}


export async function savePurchaseOrder(orderData: Omit<PurchaseOrder, 'status'>): Promise<PurchaseOrder> {
    const orderWithStatus: PurchaseOrder = {
        ...orderData,
        status: 'pending'
    };
    
    const existingOrderIndex = purchaseOrders.findIndex(order => order.id === orderData.id);

    if (existingOrderIndex > -1) {
        // This case might happen if user saves a pre-filled form again.
        // We'll just update it.
        purchaseOrders[existingOrderIndex] = {
            ...purchaseOrders[existingOrderIndex],
            ...orderWithStatus,
        };
        return purchaseOrders[existingOrderIndex];
    } else {
        purchaseOrders.push(orderWithStatus);
        nextPurchaseOrderId++;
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
  const { startDate, endDate, warehouseName, filterType, filterValue } = options;

  const reportItems: ConsumptionReportItem[] = [];

  // Set time to start and end of day for accurate date range filtering
  const startOfDay = new Date(startDate);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(endDate);
  endOfDay.setHours(23, 59, 59, 999);

  const notesInDateRange = deliveryNotes.filter(note => {
    const noteDate = new Date(note.date);
    return noteDate >= startOfDay && noteDate <= endOfDay;
  });
  
  for (const note of notesInDateRange) {
    // Check if the note itself belongs to the correct warehouse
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
          // The vehicle registration is stored as "REG - TYPE"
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
      const item = inventory.find(i => i.id === Number(filterValue));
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
