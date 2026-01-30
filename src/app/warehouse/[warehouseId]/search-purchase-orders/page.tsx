
import { getPurchaseOrders, getStoreByName } from "@/lib/data";
import { notFound } from "next/navigation";
import { SearchPurchaseOrdersClient } from "@/components/search/search-purchase-orders-client";
import type { User } from "@/lib/types";

export default async function SearchPurchaseOrdersPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);
  if (!store) {
    notFound();
  }

  // Bypassing auth for debugging.
  // In a real app, this would come from getSession()
   const sessionUser: Omit<User, 'password'> = {
      id: 1,
      username: 'admin',
      role: 'Admin',
  };

  if (sessionUser.role !== 'Admin') {
      notFound();
  }

  const allPurchaseOrders = await getPurchaseOrders();
  
  // Filter orders for the current warehouse
  const warehousePurchaseOrders = allPurchaseOrders.filter(order => order.warehouseId === params.warehouseId);

  return (
    <SearchPurchaseOrdersClient 
      initialOrders={warehousePurchaseOrders}
      warehouseId={params.warehouseId}
    />
  );
}
