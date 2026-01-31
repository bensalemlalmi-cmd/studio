
import { getInventoryByWarehouse, getBeneficiaries, getStoreByName, getNextDeliveryNoteNumber, getVehicles } from "@/lib/data";
import { notFound, redirect } from "next/navigation";
import { DeliveryNoteForm } from "@/components/delivery-note/delivery-note-form";
import { getSession } from "@/lib/auth";

export default async function DeliveryNotePage({ params }: { params: { warehouseId: string } }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  // Admins cannot create delivery notes. Redirect them back to the warehouse page.
  if (session.user.role === 'Admin') {
    const warehouseUrl = `/warehouse/${params.warehouseId}`;
    redirect(warehouseUrl);
  }
  
  const store = await getStoreByName(params.warehouseId);

  if (!store) {
    notFound();
  }

  // The line below calls a function with side-effects. This is not ideal in a Server Component
  // but for this mock prototype, it will demonstrate the sequential number feature.
  // In a real app, this would be a transaction in a database when the note is saved.
  const noteNumber = await getNextDeliveryNoteNumber();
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
    />
  );
}
