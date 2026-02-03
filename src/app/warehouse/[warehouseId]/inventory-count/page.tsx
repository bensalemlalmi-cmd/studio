import { InventoryCountClient } from "@/components/inventory/inventory-count-client";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

// Helper function to capitalize words
function capitalize(str: string) {
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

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

  // No longer fetching data server-side to avoid admin SDK issues
  const warehouseName = capitalize(params.warehouseId);

  return <InventoryCountClient 
    warehouseName={warehouseName} 
  />;
}
