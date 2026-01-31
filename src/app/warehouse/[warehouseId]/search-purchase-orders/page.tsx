
import { getPurchaseOrders, getStoreByName } from "@/lib/data";
import { notFound, redirect } from "next/navigation";
import { SearchPurchaseOrdersClient } from "@/components/search/search-purchase-orders-client";
import { getSession } from "@/lib/auth";

export default async function SearchPurchaseOrdersPage({ params }: { params: { warehouseId: string } }) {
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
