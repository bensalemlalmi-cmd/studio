import { getInventoryByWarehouse, getStoreByName } from "@/lib/data";
import { InventoryClient } from "@/components/inventory/inventory-client";
import { notFound } from "next/navigation";

export default async function WarehousePage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);

  return <InventoryClient initialItems={inventoryItems} warehouseName={store.store_name} />;
}
