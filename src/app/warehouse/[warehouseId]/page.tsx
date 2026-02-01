import { getInventoryByWarehouse, getStoreByName, getVehicles, getUnits } from "@/lib/data";
import { InventoryClient } from "@/components/inventory/inventory-client";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function WarehouseInventoryPage({ params }: { params: { warehouseId: string } }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }
  
  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);
  const vehicles = await getVehicles();
  const units = await getUnits();

  // Diagnostic step: Force employee role
  return <InventoryClient 
    initialItems={inventoryItems} 
    warehouseName={store.store_name} 
    userRole="Employé" 
    vehicles={vehicles} 
    units={units}
    warehouseId={params.warehouseId} 
  />;
}
