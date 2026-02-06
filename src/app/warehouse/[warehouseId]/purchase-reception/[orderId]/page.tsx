import { ReceptionFormClient } from "@/components/reception/reception-form-client";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";


export default async function ReceivePurchaseOrderPage({ params }: { params: { warehouseId: string, orderId: string } }) {
    const session = await getSession();
    if (!session || session.user.role !== 'Admin') {
        redirect(`/warehouse/${params.warehouseId}`);
    }

    return (
        <ReceptionFormClient 
            invoiceId={params.orderId}
            warehouseId={params.warehouseId}
        />
    );
}
