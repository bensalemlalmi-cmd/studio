
import { getStoreByName, getStockAnalysis, getUnits, getVehicles, getPendingPurchaseOrders } from "@/lib/data";
import { notFound } from "next/navigation";
import { StatisticsClient } from "@/components/statistics/statistics-client";

export default async function StatisticsPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  const analysis = await getStockAnalysis(params.warehouseId);
  const units = await getUnits();
  const vehicles = await getVehicles();
  const pendingPOs = await getPendingPurchaseOrders(params.warehouseId);

  return (
    <StatisticsClient 
        analysis={analysis} 
        units={units}
        vehicles={vehicles}
        warehouseId={params.warehouseId}
        pendingPOs={pendingPOs}
    />
  );
}
