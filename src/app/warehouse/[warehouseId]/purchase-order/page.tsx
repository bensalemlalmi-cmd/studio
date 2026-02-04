import { PurchaseOrderForm } from "@/components/purchase-order/purchase-order-form";

function capitalize(str: string) {
    if (!str) return '';
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export default function PurchaseOrderPage({ params, searchParams }: { params: { warehouseId: string }, searchParams: { id?: string } }) {
  const warehouseName = capitalize(params.warehouseId);

  return (
    <PurchaseOrderForm
      warehouseName={warehouseName}
      warehouseId={params.warehouseId}
      orderId={searchParams.id}
    />
  );
}
