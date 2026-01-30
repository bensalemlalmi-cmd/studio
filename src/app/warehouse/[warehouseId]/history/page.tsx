import { getInventoryByWarehouse, getStoreByName, getVehicles } from "@/lib/data";
import { InventoryClient } from "@/components/inventory/inventory-client";
import { notFound } from "next/navigation";

export default async function ReportsPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);
  const vehicles = await getVehicles();

  return (
    <InventoryClient 
        inventoryItems={inventoryItems} 
        vehicles={vehicles} 
        warehouseName={store.store_name} 
        warehouseId={params.warehouseId}
    />
  );
}
