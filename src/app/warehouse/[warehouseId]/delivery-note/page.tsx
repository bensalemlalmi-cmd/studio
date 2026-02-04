
import { redirect } from "next/navigation";
import { DeliveryNoteForm } from "@/components/delivery-note/delivery-note-form";
import { getSession } from "@/lib/auth";

function capitalize(str: string) {
    if (!str) return '';
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export default async function DeliveryNotePage({ params, searchParams }: { params: { warehouseId: string }, searchParams: { id?: string } }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  // For editing, only admins are allowed.
  if (searchParams.id && session.user.role !== 'Admin') {
    redirect(`/warehouse/${params.warehouseId}/delivery-note`);
  }
  
  const warehouseName = capitalize(params.warehouseId);

  // Data fetching is moved to the client component.
  return (
    <DeliveryNoteForm
      warehouseName={warehouseName}
      warehouseId={params.warehouseId}
      noteId={searchParams.id}
    />
  );
}
