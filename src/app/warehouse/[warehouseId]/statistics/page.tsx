
import { StatisticsClient } from "@/components/statistics/statistics-client";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

function capitalize(str: string) {
    if (!str) return '';
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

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

  const warehouseName = capitalize(params.warehouseId);

  return (
    <StatisticsClient 
        warehouseId={params.warehouseId}
        warehouseName={warehouseName}
    />
  );
}

