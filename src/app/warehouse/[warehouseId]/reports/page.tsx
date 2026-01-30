import { getInventoryByWarehouse, getStoreByName, getVehicles } from "@/lib/data";
import { ReportClient } from "@/components/reports/report-client";
import { notFound } from "next/navigation";

export default async function ReportsPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);
  const vehicles = await getVehicles();

  return (
    <ReportClient 
        inventoryItems={inventoryItems} 
        vehicles={vehicles} 
        warehouseName={store.store_name} 
        warehouseId={params.warehouseId}
    />
  );
}
