import { InvoiceForm } from "@/components/reception/invoice-form";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function NewInvoicePage({ params }: { params: { warehouseId: string } }) {
    const session = await getSession();
    if (!session || session.user.role !== 'Admin') {
        redirect(`/warehouse/${params.warehouseId}`);
    }

    return (
        <InvoiceForm warehouseId={params.warehouseId} />
    );
}
