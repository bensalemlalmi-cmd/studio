import { getInventoryByWarehouse, getStoreByName, getVehicles, getBeneficiaries } from "@/lib/data";
import { ReportClient } from "@/components/reports/report-client";
import { notFound } from "next/navigation";

export default async function ReportsPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);
  const vehicles = await getVehicles();
  const beneficiaries = await getBeneficiaries();

  return (
    <ReportClient 
        inventoryItems={inventoryItems} 
        vehicles={vehicles} 
        beneficiaries={beneficiaries}
        warehouseName={store.store_name} 
        warehouseId={params.warehouseId}
    />
  );
}
