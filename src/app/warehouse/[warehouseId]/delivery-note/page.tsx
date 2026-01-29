
import { getInventoryByWarehouse, getBeneficiaries, getStoreByName } from "@/lib/data";
import { notFound } from "next/navigation";
import { DeliveryNoteForm } from "@/components/delivery-note/delivery-note-form";

export default async function DeliveryNotePage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);
  const beneficiaries = await getBeneficiaries();

  return (
    <DeliveryNoteForm
      inventoryItems={inventoryItems}
      beneficiaries={beneficiaries}
      warehouseName={store.store_name}
    />
  );
}
