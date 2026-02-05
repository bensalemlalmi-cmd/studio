import { adminDb } from './firebase-admin';
import type { Store, User, InventoryItem, Unit, Vehicle, Beneficiary, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport } from './types';

// Helper to convert snapshot to array of documents with IDs
function snapshotToArray<T>(snapshot: FirebaseFirestore.QuerySnapshot): (T & { id: string })[] {
    if (snapshot.empty) {
        return [];
    }
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T & { id: string }));
}

// Helper to convert a single doc snapshot to a document with ID
function docSnapshotToObject<T>(doc: FirebaseFirestore.DocumentSnapshot): (T & { id: string }) | null {
    if (!doc.exists) {
        return null;
    }
    return { id: doc.id, ...doc.data() } as T & { id: string };
}

// These functions use the Admin SDK and are intended for server-side use.
// Due to environment configuration issues, they may not work and have been
// replaced by client-side data fetching in most components.
// They are kept here for potential future use in a properly configured server environment.

export async function getStores(): Promise<Store[]> {
    const snapshot = await adminDb.collection('stores').get();
    return snapshotToArray<Store>(snapshot);
}

export async function getUsers(): Promise<User[]> {
    const snapshot = await adminDb.collection('users').get();
    return snapshotToArray<User>(snapshot);
}

export async function getInventory(): Promise<InventoryItem[]> {
    const snapshot = await adminDb.collection('inventoryItems').get();
    return snapshotToArray<InventoryItem>(snapshot);
}

export async function getStoreByName(warehouseSlug: string): Promise<Store | null> {
    const warehouseName = warehouseSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    const snapshot = await adminDb.collection('stores').where('storeName', '==', warehouseName).limit(1).get();
    if (snapshot.empty) {
        return null;
    }
    return docSnapshotToObject<Store>(snapshot.docs[0]);
}

export async function getInventoryByWarehouse(warehouseSlug: string): Promise<InventoryItem[]> {
    const warehouseName = warehouseSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    const snapshot = await adminDb.collection('inventoryItems').where('warehouse', '==', warehouseName).get();
    return snapshotToArray<InventoryItem>(snapshot);
}

export async function getBeneficiaries(): Promise<Beneficiary[]> {
    const snapshot = await adminDb.collection('beneficiaries').get();
    return snapshotToArray<Beneficiary>(snapshot);
}

export async function getVehicles(): Promise<Vehicle[]> {
    const snapshot = await adminDb.collection('vehicles').get();
    return snapshotToArray<Vehicle>(snapshot);
}

export async function getUnits(): Promise<Unit[]> {
    const snapshot = await adminDb.collection('units').get();
    return snapshotToArray<Unit>(snapshot);
}

export async function getDeliveryNotes(): Promise<DeliveryNote[]> {
    const snapshot = await adminDb.collection('deliveryNotes').orderBy('date', 'desc').get();
    return snapshotToArray<DeliveryNote>(snapshot);
}

export async function getDeliveryNoteById(id: string): Promise<DeliveryNote | null> {
    const doc = await adminDb.collection('deliveryNotes').doc(id).get();
    return docSnapshotToObject<DeliveryNote>(doc);
}

export async function getCancellationNotes(): Promise<CancellationNote[]> {
    const snapshot = await adminDb.collection('cancellationNotes').orderBy('date', 'desc').get();
    return snapshotToArray<CancellationNote>(snapshot);
}

export async function getPurchaseOrders(): Promise<PurchaseOrder[]> {
    const snapshot = await adminDb.collection('purchaseOrders').orderBy('date', 'desc').get();
    return snapshotToArray<PurchaseOrder>(snapshot);
}

export async function getInventoryCounts(): Promise<InventoryCountReport[]> {
    const snapshot = await adminDb.collection('inventoryCounts').orderBy('date', 'desc').get();
    return snapshotToArray<InventoryCountReport>(snapshot);
}

export async function getPendingPurchaseOrders(warehouseSlug: string): Promise<PurchaseOrder[]> {
    const snapshot = await adminDb.collection('purchaseOrders').where('warehouseId', '==', warehouseSlug).where('status', '==', 'pending').get();
    return snapshotToArray<PurchaseOrder>(snapshot);
}


export async function getStockAnalysis(warehouseSlug: string): Promise<{ mostConsumed: any[], lowStock: InventoryItem[], outOfStock: InventoryItem[] }> {
    const inventory = await getInventoryByWarehouse(warehouseSlug);
    const lowStock = inventory.filter(item => item.qty > 0 && item.qty <= item.minStock);
    const outOfStock = inventory.filter(item => item.qty === 0);

    // This is a complex calculation. For now, I'll return a placeholder for mostConsumed.
    // A real implementation would require analyzing transactions or delivery notes.
    const mostConsumed = inventory.slice(0, 5).map(item => ({ ...item, consumption: Math.floor(Math.random() * 100) }));

    return {
        mostConsumed,
        lowStock,
        outOfStock,
    };
}
