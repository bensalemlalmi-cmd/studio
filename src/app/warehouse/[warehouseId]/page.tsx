import { getInventoryByWarehouse, getStoreByName } from "@/lib/data";
import { InventoryClient } from "@/components/inventory/inventory-client";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import type { User } from "@/lib/types";

export default async function WarehousePage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }
  
  const session = await getSession();
  const userRole = session?.user?.role || 'Employé'; // Default to Employé if no session for safety

  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);

  return <InventoryClient initialItems={inventoryItems} warehouseName={store.store_name} userRole={userRole} />;
}
