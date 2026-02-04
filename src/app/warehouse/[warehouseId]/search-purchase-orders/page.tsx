
import { redirect } from "next/navigation";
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

  // Data fetching is now handled on the client-side.
  return (
    <SearchPurchaseOrdersClient 
      warehouseId={params.warehouseId}
    />
  );
}
