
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

  // Data fetching is now handled on the client.
  return (
    <SearchDeliveryNotesClient warehouseId={params.warehouseId} userRole={session.user.role} />
  );
}
