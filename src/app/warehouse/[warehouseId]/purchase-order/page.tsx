
import { getStoreByName, getNextPurchaseOrderNumber, getUnits, getPurchaseOrders } from "@/lib/data";
import { notFound } from "next/navigation";
import { PurchaseOrderForm } from "@/components/purchase-order/purchase-order-form";

export default async function PurchaseOrderPage({ params, searchParams }: { params: { warehouseId: string }, searchParams: { id?: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  let existingOrder = null;
  if (searchParams.id) {
    const allOrders = await getPurchaseOrders();
    existingOrder = allOrders.find(o => o.id === searchParams.id && o.warehouseId === params.warehouseId && o.status === 'pending') || null;
    
    // If an ID is provided but not found or not pending, treat as an error or redirect
    if (!existingOrder) {
        notFound();
    }
  }

  const noteNumber = existingOrder ? existingOrder.id : await getNextPurchaseOrderNumber();
  const units = await getUnits();

  return (
    <PurchaseOrderForm
      warehouseName={store.store_name}
      warehouseId={params.warehouseId}
      noteNumber={noteNumber}
      units={units}
      existingOrder={existingOrder}
    />
  );
}
