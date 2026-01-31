
import { getStoreByName, getStockAnalysis, getUnits, getVehicles, getPendingPurchaseOrders } from "@/lib/data";
import { notFound, redirect } from "next/navigation";
import { StatisticsClient } from "@/components/statistics/statistics-client";
import { getSession } from "@/lib/auth";

export default async function StatisticsPage({ params }: { params: { warehouseId: string } }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  
  // This page is for Admins only.
  if (session.user.role !== 'Admin') {
      const warehouseUrl = `/warehouse/${params.warehouseId}`;
      redirect(warehouseUrl);
  }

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
