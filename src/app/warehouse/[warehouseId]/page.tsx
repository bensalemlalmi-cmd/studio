import { InventoryClient } from "@/components/inventory/inventory-client";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

// Helper function to capitalize words
function capitalize(str: string) {
    return str.replace(/\b\w/g, l => l.toUpperCase());
}

export default async function WarehouseInventoryPage({ params }: { params: { warehouseId: string } }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  
  const warehouseName = capitalize(params.warehouseId.replace(/-/g, ' '));

  return <InventoryClient 
    warehouseName={warehouseName} 
    userRole={session.user.role} 
    warehouseId={params.warehouseId} 
  />;
}
