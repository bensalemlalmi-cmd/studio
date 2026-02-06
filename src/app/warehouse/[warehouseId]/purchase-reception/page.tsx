import { ReceptionListClient } from "@/components/reception/reception-list-client";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function PurchaseReceptionPage({ params }: { params: { warehouseId: string } }) {
  const session = await getSession();
  if (!session || session.user.role !== 'Admin') {
      redirect(`/warehouse/${params.warehouseId}`);
  }
  return (
    <ReceptionListClient warehouseId={params.warehouseId} />
  );
}
