import { ReportClient } from "@/components/reports/report-client";

function capitalize(str: string) {
    if (!str) return '';
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export default async function ReportsPage({ params }: { params: { warehouseId: string } }) {
  const warehouseName = capitalize(params.warehouseId);

  return (
    <ReportClient 
        warehouseName={warehouseName} 
        warehouseId={params.warehouseId}
    />
  );
}
