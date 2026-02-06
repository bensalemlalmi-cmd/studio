import { ReceptionListClient } from "@/components/reception/reception-list-client";

export default function PurchaseReceptionPage({ params }: { params: { warehouseId: string } }) {

  return (
    <ReceptionListClient warehouseId={params.warehouseId} />
  );
}
