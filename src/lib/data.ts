import type { User, Store, InventoryItem, Beneficiary, Vehicle, DeliveryNote, DeliveryNoteItem, Supplier, PurchaseOrder, Report, ConsumptionReportItem, Unit, PurchaseOrderItem, CancellationNote, InventoryCountReport } from '@/lib/types';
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
    cancellationNotes: CancellationNote[];
    inventoryCounts: (InventoryCountReport & { id: string })[];
  }
};

// Initialize DB if it doesn't exist
if (!g.db) {
    g.db = {
        users: [
            { id: 1, username: 'admin', password: '123', role: 'Admin' },
            { id: 2, username: 'magasin1', password: '123', role: 'Employé', warehouse: 'MAGASIN PIÈCES' },
            { id: 3, username: 'magasin2', password: '123', role: 'Employé', warehouse: 'MAGASIN LUBRIFIANTS' },
            { id: 4, username: 'brahim', password: '123', role: 'Employé', warehouse: 'MAGASIN PIÈCES' },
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
        cancellationNotes: [],
        inventoryCounts: [],
    };
}
const db = g.db!;

const getNextIdForYear = (prefix: 'BS' | 'BC' | 'ANN-BS') => {
    const allNotes = [...(db.deliveryNotes || []), ...(db.purchaseOrders || []), ...(db.cancellationNotes || [])];
    const year = new Date().getFullYear().toString().slice(-2);
    let maxId = 0;

    allNotes.forEach(note => {
        const idPrefix = note.id.startsWith('ANN-') ? `ANN-${note.id.substring(4, 8)}` : note.id.substring(0, 4);
        const [idPart, yearPart] = (note.id.startsWith('ANN-') ? note.id.substring(4) : note.id).split('/');
        
        if (yearPart === year) {
            const num = parseInt(idPart, 10);
            if (!isNaN(num) && num > maxId) {
                maxId = num;
            }
        }
    });

    const newNumericId = (maxId + 1).toString().padStart(4, '0');
    
    if (prefix === 'ANN-BS') {
        return `ANN-${newNumericId}/${year}`;
    }
    
    return `${newNumericId}/${year}`;
};

export async function getLastConsumptionDate(itemId: number, vehicleRegistration: string): Promise<Date | null> {
    const sortedNotes = [...(db.deliveryNotes || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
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
  return db.users || [];
}

export async function getUser(username: string): Promise<User | undefined> {
  return db.users.find(u => u.username === username);
}

export async function getStores(): Promise<Store[]> {
  return db.stores || [];
}

export async function getStoreByName(name: string): Promise<Store | undefined> {
    // This function handles slug-like names from URLs (e.g., "magasin-pieces")
    // and finds the corresponding store (e.g., "MAGASIN PIÈCES").
    try {
        const decodedName = decodeURIComponent(name);
        const normalizedLookupName = decodedName.replace(/-/g, ' ').toUpperCase().normalize('NFC');
        
        return db.stores.find(s => 
            s.store_name.toUpperCase().normalize('NFC') === normalizedLookupName
        );
    } catch (e) {
        // URIError can happen with malformed slugs
        console.error("Error decoding store name from URL:", name, e);
        return undefined;
    }
}

export async function getInventory(): Promise<InventoryItem[]> {
    return db.inventory || [];
}

export async function getInventoryByWarehouse(warehouseName: string): Promise<InventoryItem[]> {
  const decodedWarehouseName = decodeURIComponent(warehouseName);
  const normalizedName = decodedWarehouseName.replace(/-/g, ' ').toUpperCase();
  return (db.inventory || []).filter(item => item.warehouse.toUpperCase() === normalizedName);
}

export async function getBeneficiaries(): Promise<Beneficiary[]> {
  return db.beneficiaries || [];
}

export async function getVehicles(): Promise<Vehicle[]> {
    return db.vehicles || [];
}

export async function getSuppliers(): Promise<Supplier[]> {
    return db.suppliers || [];
}

export async function getUnits(): Promise<Unit[]> {
    return db.units || [];
}

export async function isVehicleUsed(vehicleId: number): Promise<boolean> {
    const vehicle = db.vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return false;

    const vehicleRegString = `${vehicle.registrationNumber} - ${vehicle.type}`;

    for (const note of (db.deliveryNotes || [])) {
        for (const item of note.items) {
            if (item.vehicleRegistration === vehicleRegString) {
                return true;
            }
        }
    }
    return false;
}

export async function isUnitUsed(unitId: number): Promise<boolean> {
    const unit = db.units.find(u => u.id === unitId);
    if (!unit) return false;

    return (db.inventory || []).some(item => item.unit === unit.name);
}

export async function getDeliveryNotes(): Promise<DeliveryNote[]> {
    return db.deliveryNotes || [];
}

export async function getDeliveryNoteById(id: string): Promise<DeliveryNote | undefined> {
    return (db.deliveryNotes || []).find(note => note.id === id);
}

export async function getCancellationNotes(): Promise<CancellationNote[]> {
    return db.cancellationNotes || [];
}

export async function getPurchaseOrders(): Promise<PurchaseOrder[]> {
    return db.purchaseOrders || [];
}

export async function getPendingPurchaseOrders(warehouseId: string): Promise<PurchaseOrder[]> {
    const normalizedId = warehouseId.toLowerCase().replace(/ /g, '-');
    return (db.purchaseOrders || []).filter(po => po.warehouseId === normalizedId && po.status === 'pending');
}

export async function getStockAnalysis(warehouseName: string): Promise<{
    mostConsumed: (InventoryItem & { consumption: number })[];
    lowStock: InventoryItem[];
    outOfStock: InventoryItem[];
}> {
    const warehouseSlug = warehouseName.toLowerCase().replace(/ /g, '-');
    const warehouseInventory = (db.inventory || []).filter(item => item.warehouse.toLowerCase().replace(/ /g, '-') === warehouseSlug);

    const consumptionMap = new Map<number, number>();
    (db.deliveryNotes || []).forEach(note => {
        if (note.status === 'valid' || note.status === 'partially-cancelled') {
            note.items.forEach(item => {
                if (item.inventoryItem.warehouse.toLowerCase().replace(/ /g, '-') === warehouseSlug) {
                    const currentConsumption = consumptionMap.get(item.inventoryItem.id) || 0;
                    
                    const returnedQty = db.cancellationNotes
                        .filter(cn => cn.originalNoteId === note.id)
                        .flatMap(cn => cn.itemsReturned)
                        .filter(ri => ri.inventoryItem.id === item.inventoryItem.id)
                        .reduce((sum, ri) => sum + ri.quantity, 0);

                    const netConsumption = item.quantity - returnedQty;
                    consumptionMap.set(item.inventoryItem.id, currentConsumption + netConsumption);
                }
            });
        }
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

export async function getInventoryCounts(): Promise<(InventoryCountReport & {id: string})[]> {
    return db.inventoryCounts || [];
}


export async function addUser(data: Omit<User, 'id'>): Promise<User> {
    const newUser: User = {
        id: db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1,
        ...data,
    };
    db.users.push(newUser);
    return newUser;
}

export async function editUser(userId: number, data: Partial<Omit<User, 'id'>>): Promise<User | null> {
    const userIndex = db.users.findIndex(u => u.id === userId);
    if (userIndex > -1) {
        const oldUser = db.users[userIndex];
        db.users[userIndex] = { ...oldUser, ...data } as User;
        return db.users[userIndex];
    }
    return null;
}

export async function deleteUser(userId: number): Promise<{ success: boolean }> {
    const initialLength = db.users.length;
    db.users = db.users.filter(u => u.id !== userId);
    return { success: db.users.length < initialLength };
}

export async function addStore(storeName: string): Promise<Store> {
    const newStore: Store = {
        id: db.stores.length > 0 ? Math.max(...db.stores.map(s => s.id)) + 1 : 1,
        store_name: storeName.toUpperCase(),
    };
    db.stores.push(newStore);
    return newStore;
}

export async function deleteStore(storeId: number): Promise<{ success: boolean }> {
    const storeToDelete = db.stores.find(s => s.id === storeId);
    if (!storeToDelete) return { success: false };

    db.stores = db.stores.filter(s => s.id !== storeId);

    db.users = db.users.map(u => {
        if (u.warehouse === storeToDelete.store_name) {
            return { ...u, warehouse: undefined };
        }
        return u;
    });

    return { success: true };
}

export async function addInventoryItem(item: Omit<InventoryItem, 'id' | 'entry_date'>): Promise<InventoryItem> {
    const newItem: InventoryItem = {
        id: db.inventory.length > 0 ? Math.max(...db.inventory.map(i => i.id)) + 1 : 1,
        ...item,
        entry_date: new Date().toISOString(),
    };
    db.inventory.push(newItem);
    return newItem;
}

export async function addMultipleInventoryItems(items: Omit<InventoryItem, 'id' | 'entry_date' | 'warehouse'>[], warehouseName: string): Promise<InventoryItem[]> {
    const newItems: InventoryItem[] = [];
    let currentMaxId = db.inventory.length > 0 ? Math.max(...db.inventory.map(i => i.id)) : 0;
    let currentUnitMaxId = db.units.length > 0 ? Math.max(...db.units.map(u => u.id)) : 0;

    const existingUnits = new Set(db.units.map(u => u.name.toLowerCase()));

    for (const item of items) {
        // Handle new units
        if (item.unit && !existingUnits.has(item.unit.toLowerCase())) {
            currentUnitMaxId++;
            const newUnit: Unit = {
                id: currentUnitMaxId,
                name: item.unit,
            };
            db.units.push(newUnit);
            existingUnits.add(item.unit.toLowerCase()); // Add to set to avoid duplicates within the same import
        }
        
        // Categories are created implicitly with the item, so no special handling is needed here.

        currentMaxId++;
        const newItem: InventoryItem = {
            ...item,
            id: currentMaxId,
            entry_date: new Date().toISOString(),
            warehouse: warehouseName,
        };
        db.inventory.push(newItem);
        newItems.push(newItem);
    }

    return newItems;
}

export async function updateInventoryItem(id: number, data: Partial<InventoryItem> & { new_stock_price?: number }): Promise<InventoryItem | null> {
    const itemIndex = db.inventory.findIndex(i => i.id === id);
    if (itemIndex > -1) {
        const oldItem = db.inventory[itemIndex];
        const { new_stock_price, ...restOfData } = data;

        if (restOfData.qty !== undefined && new_stock_price !== undefined && new_stock_price > 0 && restOfData.qty > oldItem.qty) {
            const oldQty = oldItem.qty;
            const oldPmp = oldItem.pmp;
            const newQtyAdded = restOfData.qty - oldQty;
            const newTotalQty = restOfData.qty;

            const newPmp = newTotalQty > 0 
                ? (oldQty * oldPmp + newQtyAdded * new_stock_price) / newTotalQty
                : new_stock_price;
            
            db.inventory[itemIndex] = { ...oldItem, ...restOfData, pmp: newPmp, entry_date: new Date().toISOString() };
        } 
        else {
             db.inventory[itemIndex] = { ...oldItem, ...restOfData };
        }

        return db.inventory[itemIndex];
    }
    return null;
}

export async function deleteInventoryItem(id: number): Promise<{ success: boolean }> {
    const initialLength = db.inventory.length;
    db.inventory = db.inventory.filter(i => i.id !== id);
    return { success: db.inventory.length < initialLength };
}

export async function addBeneficiary(name: string): Promise<Beneficiary> {
    const newBeneficiary: Beneficiary = {
        id: db.beneficiaries.length > 0 ? Math.max(...db.beneficiaries.map(b => b.id)) + 1 : 1,
        name,
    };
    db.beneficiaries.push(newBeneficiary);
    return newBeneficiary;
}

export async function deleteBeneficiary(id: number): Promise<{ success: boolean }> {
    const initialLength = db.beneficiaries.length;
    db.beneficiaries = db.beneficiaries.filter(b => b.id !== id);
    return { success: db.beneficiaries.length < initialLength };
}

export async function addVehicle(data: {registrationNumber: string, type: string}): Promise<Vehicle> {
    const newVehicle: Vehicle = {
        id: db.vehicles.length > 0 ? Math.max(...db.vehicles.map(v => v.id)) + 1 : 1,
        registrationNumber: data.registrationNumber,
        type: data.type,
    };
    db.vehicles.push(newVehicle);
    return newVehicle;
}

export async function deleteVehicle(id: number): Promise<{ success: boolean; message?: string }> {
    const used = await isVehicleUsed(id);
    if (used) {
        return { success: false, message: 'Cannot delete a vehicle that is linked to a delivery note.' };
    }

    const initialLength = db.vehicles.length;
    db.vehicles = db.vehicles.filter(v => v.id !== id);
    const success = db.vehicles.length < initialLength;

    if (!success) {
        return { success: false, message: 'Vehicle not found.' };
    }
    return { success: true, message: 'Vehicle deleted successfully!' };
}

export async function addSupplier(name: string): Promise<Supplier> {
    const newSupplier: Supplier = {
        id: db.suppliers.length > 0 ? Math.max(...db.suppliers.map(s => s.id)) + 1 : 1,
        name,
    };
    db.suppliers.push(newSupplier);
    return newSupplier;
}

export async function deleteSupplier(id: number): Promise<{ success: boolean }> {
    const initialLength = db.suppliers.length;
    db.suppliers = db.suppliers.filter(s => s.id !== id);
    return { success: db.suppliers.length < initialLength };
}

export async function addUnit(name: string): Promise<Unit> {
    const newUnit: Unit = {
        id: db.units.length > 0 ? Math.max(...db.units.map(u => u.id)) + 1 : 1,
        name,
    };
    db.units.push(newUnit);
    return newUnit;
}

export async function deleteUnit(id: number): Promise<{ success: boolean; message?: string }> {
    const used = await isUnitUsed(id);
    if (used) {
        return { success: false, message: 'Cannot delete a unit that is in use by an inventory item.' };
    }

    const initialLength = db.units.length;
    db.units = db.units.filter(u => u.id !== id);
    const success = db.units.length < initialLength;

    if (!success) {
        return { success: false, message: 'Unit not found.' };
    }
    return { success: true, message: 'Unit deleted successfully!' };
}

export async function editCategory(oldName: string, newName: string): Promise<{ success: boolean; count: number; message?: string }> {
    if (!oldName || !newName || oldName === newName) {
        return { success: false, count: 0, message: "Invalid category names provided." };
    }
    
    // Check if new name already exists, which could be confusing
    const newNameExists = db.inventory.some(item => item.category === newName);
    if (newNameExists) {
        return { success: false, count: 0, message: `The category '${newName}' already exists.` };
    }

    let updatedCount = 0;
    db.inventory.forEach(item => {
        if (item.category === oldName) {
            item.category = newName;
            updatedCount++;
        }
    });

    if (updatedCount === 0) {
        return { success: false, count: 0, message: `Category '${oldName}' not found on any item.` };
    }

    return { success: true, count: updatedCount };
}

export async function saveDeliveryNote(noteData: Omit<DeliveryNote, 'id' | 'status'>): Promise<DeliveryNote> {
    const newId = getNextIdForYear('BS');
    const newNote: DeliveryNote = { ...noteData, id: newId, status: 'valid' };
    
    // Check for duplicate ID just in case
    if (db.deliveryNotes.some(n => n.id === newId)) {
        throw new Error('A delivery note with this ID already exists.');
    }

    db.deliveryNotes.push(newNote);

    for (const item of noteData.items) {
        const inventoryItem = db.inventory.find(i => i.id === item.inventoryItem.id);
        if (inventoryItem) {
            inventoryItem.qty = Math.max(0, inventoryItem.qty - item.quantity);
        }
    }
    
    return newNote;
}

export async function updateDeliveryNote(id: string, noteData: Omit<DeliveryNote, 'id' | 'status'>): Promise<DeliveryNote | null> {
    const noteIndex = db.deliveryNotes.findIndex(note => note.id === id);
    if (noteIndex === -1) {
        return null; // Note not found
    }
    const originalNote = db.deliveryNotes[noteIndex];

    if (originalNote.status === 'cancelled') {
        throw new Error('Cannot edit a cancelled delivery note.');
    }

    const fullNoteData: DeliveryNote = { ...noteData, id, status: 'valid' };

    const stockSnapshot = new Map<number, number>();
    const allItemIds = new Set([...originalNote.items.map(i => i.inventoryItem.id), ...fullNoteData.items.map(i => i.inventoryItem.id)]);
    
    allItemIds.forEach(itemId => {
        const invItem = db.inventory.find(i => i.id === itemId);
        if (invItem) {
            stockSnapshot.set(itemId, invItem.qty);
        }
    });

    try {
        // Revert old stock changes
        for (const item of originalNote.items) {
            const inventoryItem = db.inventory.find(i => i.id === item.inventoryItem.id);
            if (inventoryItem) {
                inventoryItem.qty += item.quantity;
            }
        }

        // Apply new stock changes
        for (const item of fullNoteData.items) {
            const inventoryItem = db.inventory.find(i => i.id === item.inventoryItem.id);
            if (inventoryItem) {
                if (inventoryItem.qty < item.quantity) {
                    throw new Error(`Stock insuffisant pour ${inventoryItem.item_name}. Disponible: ${inventoryItem.qty}, Requis: ${item.quantity}`);
                }
                inventoryItem.qty -= item.quantity;
            }
        }

        db.deliveryNotes[noteIndex] = fullNoteData;
        return db.deliveryNotes[noteIndex];

    } catch (error) {
        // Rollback stock changes on error
        allItemIds.forEach(itemId => {
            const invItem = db.inventory.find(i => i.id === itemId);
            if (invItem) {
                const originalQty = stockSnapshot.get(itemId);
                if (originalQty !== undefined) {
                    invItem.qty = originalQty;
                }
            }
        });
        throw error;
    }
}

export async function createCancellationNote(noteId: string, reason: string, itemsToReturn: { inventoryItemId: number, quantity: number }[]): Promise<{ success: boolean; message?: string, cancellationNote?: CancellationNote }> {
    const noteIndex = db.deliveryNotes.findIndex(note => note.id === noteId);
    if (noteIndex === -1) {
        return { success: false, message: 'Bon de sortie non trouvé.' };
    }

    const noteToCancel = db.deliveryNotes[noteIndex];

    if (noteToCancel.status === 'cancelled') {
        return { success: false, message: 'Ce bon de sortie est déjà entièrement annulé.' };
    }

    if (itemsToReturn.length === 0 || itemsToReturn.every(i => i.quantity === 0)) {
        return { success: false, message: 'Aucun article sélectionné pour le retour.' };
    }

    const returnedItemsForNote: DeliveryNoteItem[] = [];
    
    const allPreviouslyReturnedItems = db.cancellationNotes
        .filter(cn => cn.originalNoteId === noteId)
        .flatMap(cn => cn.itemsReturned);

    for (const itemToReturn of itemsToReturn) {
        if (itemToReturn.quantity === 0) continue;

        const originalItem = noteToCancel.items.find(i => i.inventoryItem.id === itemToReturn.inventoryItemId);
        if (!originalItem) {
            return { success: false, message: `L'article avec l'ID ${itemToReturn.inventoryItemId} n'existe pas dans le bon de sortie original.` };
        }

        const alreadyReturnedQty = allPreviouslyReturnedItems
            .filter(i => i.inventoryItem.id === itemToReturn.inventoryItemId)
            .reduce((sum, i) => sum + i.quantity, 0);

        if (itemToReturn.quantity > (originalItem.quantity - alreadyReturnedQty)) {
            return { success: false, message: `Impossible de retourner ${itemToReturn.quantity} de "${originalItem.inventoryItem.item_name}". Quantité maximale autorisée pour le retour : ${originalItem.quantity - alreadyReturnedQty}.` };
        }

        const inventoryItem = db.inventory.find(i => i.id === itemToReturn.inventoryItemId);
        if (inventoryItem) {
            inventoryItem.qty += itemToReturn.quantity;
            returnedItemsForNote.push({
                inventoryItem: inventoryItem,
                quantity: itemToReturn.quantity,
                vehicleRegistration: originalItem.vehicleRegistration,
            });
        } else {
             console.warn(`Item with ID ${itemToReturn.inventoryItemId} not found in inventory while cancelling delivery note ${noteId}. Stock not restored for this item.`);
        }
    }

    if (returnedItemsForNote.length === 0) {
      return { success: false, message: "Aucune quantité valide à retourner." };
    }
    
    const totalPreviouslyReturnedQty = allPreviouslyReturnedItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalReturnedInThisTx = itemsToReturn.reduce((sum, item) => sum + item.quantity, 0);
    const totalOriginalQty = noteToCancel.items.reduce((sum, item) => sum + item.quantity, 0);

    if ((totalPreviouslyReturnedQty + totalReturnedInThisTx) >= totalOriginalQty) {
        noteToCancel.status = 'cancelled';
    } else {
        noteToCancel.status = 'partially-cancelled';
    }
    
    const cancellationNoteId = getNextIdForYear('ANN-BS');
    const newCancellationNote: CancellationNote = {
        id: cancellationNoteId,
        date: new Date(),
        originalNoteId: noteToCancel.id,
        warehouseId: noteToCancel.warehouseId,
        reason: reason,
        itemsReturned: returnedItemsForNote,
        beneficiary: noteToCancel.beneficiary,
    };
    db.cancellationNotes.push(newCancellationNote);

    return { success: true, cancellationNote: newCancellationNote, message: "Bon d'annulation créé et stock mis à jour." };
}

export async function savePurchaseOrder(orderData: Partial<PurchaseOrder>): Promise<PurchaseOrder> {
    // If ID exists and is in the DB, it's an update. Otherwise, it's a creation.
    if (orderData.id && db.purchaseOrders.some(po => po.id === orderData.id)) {
        const orderIndex = db.purchaseOrders.findIndex(o => o.id === orderData.id);
        if (orderIndex === -1) {
            // This case should not be reached if the `some` check passes, but for type safety.
            throw new Error('Purchase order not found for update.');
        }
        if (db.purchaseOrders[orderIndex].status === 'completed') {
            throw new Error('Cannot edit a completed purchase order.');
        }
        const updatedOrder: PurchaseOrder = {
            ...db.purchaseOrders[orderIndex],
            ...orderData
        };
        db.purchaseOrders[orderIndex] = updatedOrder;
        return updatedOrder;
    } else {
        const newId = getNextIdForYear('BC');
        if (db.purchaseOrders.some(n => n.id === newId)) {
            throw new Error('A purchase order with this ID already exists.');
        }
        const newOrder: PurchaseOrder = {
            ...(orderData as Omit<PurchaseOrder, 'id' | 'status'>),
            id: newId,
            status: 'pending'
        };
        db.purchaseOrders.push(newOrder);
        return newOrder;
    }
}

export async function receivePurchaseOrder(orderId: string): Promise<{ success: boolean; message?: string; updatedOrder?: PurchaseOrder }> {
    const orderIndex = db.purchaseOrders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) {
        return { success: false, message: 'Purchase order not found.' };
    }
    const order = db.purchaseOrders[orderIndex];
    if (order.status !== 'pending') {
        return { success: false, message: 'Order is not pending and cannot be received.' };
    }

    const store = await getStoreByName(order.warehouseId);
    if (!store) {
         return { success: false, message: `Warehouse ${order.warehouseId} not found.` };
    }
    const warehouseName = store.store_name;

    for (const poItem of order.items) {
        const inventoryItem = db.inventory.find(i => 
            i.item_name.toLowerCase() === poItem.itemName.toLowerCase() && 
            i.category.toLowerCase() === poItem.category.toLowerCase() && 
            i.warehouse === warehouseName
        );

        if (inventoryItem) {
            const oldQty = inventoryItem.qty;
            const oldPmp = inventoryItem.pmp;
            const newQtyAdded = poItem.quantity;
            const newStockPrice = poItem.unitPrice;
            const newTotalQty = oldQty + newQtyAdded;
            
            const newPmp = newTotalQty > 0 
                ? (oldQty * oldPmp + newQtyAdded * newStockPrice) / newTotalQty 
                : newStockPrice;
            
            inventoryItem.qty = newTotalQty;
            inventoryItem.pmp = newPmp;
            inventoryItem.entry_date = new Date().toISOString(); // Update entry date
        } else {
            // Item not found, create it
            const newItem: InventoryItem = {
                id: db.inventory.length > 0 ? Math.max(...db.inventory.map(i => i.id)) + 1 : 1,
                item_name: poItem.itemName,
                category: poItem.category,
                ref: poItem.reference,
                barcode: `BC${Date.now().toString().slice(-8)}${Math.random().toString().slice(2, 5)}`,
                qty: poItem.quantity,
                pmp: poItem.unitPrice,
                warehouse: warehouseName,
                supplier: '', // Supplier info is not on PO item
                entry_date: new Date().toISOString(),
                min_stock: 10, // Default value
                unit: poItem.unit,
            };
            db.inventory.push(newItem);
        }
    }

    order.status = 'completed';
    db.purchaseOrders[orderIndex] = order;

    return { success: true, message: 'Order received and inventory updated.', updatedOrder: order };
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

  const startOfDay = new Date(startDate);
  startOfDay.setHours(0, 0, 0, 0);

  const endOfDay = new Date(endDate);
  endOfDay.setHours(23, 59, 59, 999);

  const notesInDateRange = db.deliveryNotes.filter(note => {
    const noteDate = new Date(note.date);
    return noteDate >= startOfDay && noteDate <= endOfDay && (note.status === 'valid' || note.status === 'partially-cancelled');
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
        const returnedQty = db.cancellationNotes
            .filter(cn => cn.originalNoteId === note.id)
            .flatMap(cn => cn.itemsReturned)
            .filter(ri => ri.inventoryItem.id === consumedItem.inventoryItem.id)
            .reduce((sum, ri) => sum + ri.quantity, 0);

        const netQuantity = consumedItem.quantity - returnedQty;

        if (netQuantity > 0) {
            reportItems.push({
              itemName: consumedItem.inventoryItem.item_name,
              category: consumedItem.inventoryItem.category,
              quantity: netQuantity,
              price: consumedItem.inventoryItem.pmp,
              totalPrice: netQuantity * consumedItem.inventoryItem.pmp,
              unit: consumedItem.inventoryItem.unit,
              deliveryNoteId: note.id,
              deliveryNoteDate: note.date,
              vehicleRegistration: consumedItem.vehicleRegistration,
              beneficiary: note.beneficiary,
            });
        }
      }
    }
  }

  const totalConsumptionValue = reportItems.reduce((sum, item) => sum + item.totalPrice, 0);

  let filterDisplayValue = '';
  if (filterType === 'item' && filterValue) {
      const item = db.inventory.find(i => i.id === Number(filterValue));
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

export async function saveInventoryCount(report: InventoryCountReport): Promise<InventoryCountReport & {id: string}> {
    const newId = `INV-${new Date().getFullYear()}-${(db.inventoryCounts.length + 1).toString().padStart(4, '0')}`;
    const newCountRecord = { ...report, id: newId };
    db.inventoryCounts.push(newCountRecord);
    return newCountRecord;
}
    