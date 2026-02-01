
import { getDeliveryNotes, getBeneficiaries, getStoreByName } from "@/lib/data";
import { notFound, redirect } from "next/navigation";
import { SearchDeliveryNotesClient } from "@/components/search/search-delivery-notes-client";
import { getSession } from "@/lib/auth";

export default async function SearchDeliveryNotesPage({ params }: { params: { warehouseId: string } }) {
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

  const allDeliveryNotes = await getDeliveryNotes();
  const beneficiaries = await getBeneficiaries();
  
  // Filter notes for the current warehouse
  const warehouseDeliveryNotes = allDeliveryNotes.filter(note => note.warehouseId === params.warehouseId);

  return (
    <SearchDeliveryNotesClient 
      initialNotes={warehouseDeliveryNotes}
      beneficiaries={beneficiaries}
      warehouseId={params.warehouseId}
    />
  );
}
