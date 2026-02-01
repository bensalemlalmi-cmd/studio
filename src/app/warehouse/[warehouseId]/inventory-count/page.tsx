import { getInventoryByWarehouse, getStoreByName } from "@/lib/data";
import { InventoryCountClient } from "@/components/inventory/inventory-count-client";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function InventoryCountPage({ params }: { params: { warehouseId: string } }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  // This page should probably be for Admins only
  if (session.user.role !== 'Admin') {
      const warehouseUrl = `/warehouse/${params.warehouseId}`;
      redirect(warehouseUrl);
  }

  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }
  
  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);

  return <InventoryCountClient 
    initialItems={inventoryItems} 
    warehouseName={store.store_name} 
  />;
}
