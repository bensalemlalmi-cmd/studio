
import { getDeliveryNotes, getBeneficiaries, getStoreByName } from "@/lib/data";
import { notFound } from "next/navigation";
import { SearchDeliveryNotesClient } from "@/components/search/search-delivery-notes-client";
import type { User } from "@/lib/types";

export default async function SearchDeliveryNotesPage({ params }: { params: { warehouseId: string } }) {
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
      // Or redirect to a 'not authorized' page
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
    />
  );
}
