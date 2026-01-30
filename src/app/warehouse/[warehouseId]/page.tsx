import { getInventoryByWarehouse, getStoreByName, getVehicles, getUnits } from "@/lib/data";
import { InventoryClient } from "@/components/inventory/inventory-client";
import { notFound } from "next/navigation";
import type { User } from "@/lib/types";

export default async function WarehouseInventoryPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }
  
  // Bypassing auth for debugging.
  // We'll assume an 'Admin' role to ensure all permissions are granted.
  const userRole: User['role'] = 'Admin';

  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);
  const vehicles = await getVehicles();
  const units = await getUnits();

  return <InventoryClient 
    initialItems={inventoryItems} 
    warehouseName={store.store_name} 
    userRole={userRole} 
    vehicles={vehicles} 
    units={units}
    warehouseId={params.warehouseId} 
  />;
}
