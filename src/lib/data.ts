// The `firebase-admin` SDK has been removed from this project because it is not
// compatible with the Vercel Edge runtime. All data fetching has been moved to 
// client-side components using the Firebase client SDK.
import type { Store, User, InventoryItem, Unit, Vehicle, Beneficiary, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport } from './types';

// These functions are no longer in use and are kept as placeholders.
// They will not return any data.

export async function getStores(): Promise<Store[]> {
    console.warn("getStores is a server-only function and is currently disabled.");
    return [];
}

export async function getUsers(): Promise<User[]> {
    console.warn("getUsers is a server-only function and is currently disabled.");
    return [];
}

export async function getInventory(): Promise<InventoryItem[]> {
    console.warn("getInventory is a server-only function and is currently disabled.");
    return [];
}

export async function getStoreByName(warehouseSlug: string): Promise<Store | null> {
    console.warn("getStoreByName is a server-only function and is currently disabled.");
    return null;
}

export async function getInventoryByWarehouse(warehouseSlug: string): Promise<InventoryItem[]> {
    console.warn("getInventoryByWarehouse is a server-only function and is currently disabled.");
    return [];
}

export async function getBeneficiaries(): Promise<Beneficiary[]> {
    console.warn("getBeneficiaries is a server-only function and is currently disabled.");
    return [];
}

export async function getVehicles(): Promise<Vehicle[]> {
    console.warn("getVehicles is a server-only function and is currently disabled.");
    return [];
}

export async function getUnits(): Promise<Unit[]> {
    console.warn("getUnits is a server-only function and is currently disabled.");
    return [];
}

export async function getDeliveryNotes(): Promise<DeliveryNote[]> {
    console.warn("getDeliveryNotes is a server-only function and is currently disabled.");
    return [];
}

export async function getDeliveryNoteById(id: string): Promise<DeliveryNote | null> {
    console.warn("getDeliveryNoteById is a server-only function and is currently disabled.");
    return null;
}

export async function getCancellationNotes(): Promise<CancellationNote[]> {
    console.warn("getCancellationNotes is a server-only function and is currently disabled.");
    return [];
}

export async function getPurchaseOrders(): Promise<PurchaseOrder[]> {
    console.warn("getPurchaseOrders is a server-only function and is currently disabled.");
    return [];
}

export async function getInventoryCounts(): Promise<InventoryCountReport[]> {
    console.warn("getInventoryCounts is a server-only function and is currently disabled.");
    return [];
}

export async function getPendingPurchaseOrders(warehouseSlug: string): Promise<PurchaseOrder[]> {
    console.warn("getPendingPurchaseOrders is a server-only function and is currently disabled.");
    return [];
}

export async function getStockAnalysis(warehouseSlug: string): Promise<{ mostConsumed: any[], lowStock: InventoryItem[], outOfStock: InventoryItem[] }> {
    console.warn("getStockAnalysis is a server-only function and is currently disabled.");
    return {
        mostConsumed: [],
        lowStock: [],
        outOfStock: [],
    };
}
