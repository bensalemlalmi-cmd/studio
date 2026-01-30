
import { getStoreByName, getNextPurchaseOrderNumber, getVehicles, getUnits } from "@/lib/data";
import { notFound } from "next/navigation";
import { PurchaseOrderForm } from "@/components/purchase-order/purchase-order-form";

export default async function PurchaseOrderPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  const noteNumber = await getNextPurchaseOrderNumber();
  const vehicles = await getVehicles();
  const units = await getUnits();

  return (
    <PurchaseOrderForm
      vehicles={vehicles}
      warehouseName={store.store_name}
      warehouseId={params.warehouseId}
      noteNumber={noteNumber}
      units={units}
    />
  );
}
