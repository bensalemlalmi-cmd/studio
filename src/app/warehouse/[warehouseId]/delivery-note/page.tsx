
import { getInventoryByWarehouse, getBeneficiaries, getStoreByName, getNextDeliveryNoteNumber, getVehicles, getDeliveryNoteById } from "@/lib/data";
import { notFound, redirect } from "next/navigation";
import { DeliveryNoteForm } from "@/components/delivery-note/delivery-note-form";
import { getSession } from "@/lib/auth";

export default async function DeliveryNotePage({ params, searchParams }: { params: { warehouseId: string }, searchParams: { id?: string } }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }
  
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }
  
  let existingNote = null;
  if (searchParams.id) {
    // Only admins can edit
    if (session.user.role !== 'Admin') {
      redirect(`/warehouse/${params.warehouseId}/delivery-note`);
    }
    existingNote = await getDeliveryNoteById(searchParams.id);

    if (!existingNote || existingNote.warehouseId !== params.warehouseId) {
        notFound();
    }
  }


  const noteNumber = existingNote ? existingNote.id : await getNextDeliveryNoteNumber();
  const inventoryItems = await getInventoryByWarehouse(params.warehouseId);
  const beneficiaries = await getBeneficiaries();
  const vehicles = await getVehicles();

  return (
    <DeliveryNoteForm
      inventoryItems={inventoryItems}
      beneficiaries={beneficiaries}
      vehicles={vehicles}
      warehouseName={store.store_name}
      warehouseId={params.warehouseId}
      noteNumber={noteNumber}
      existingNote={existingNote}
    />
  );
}
