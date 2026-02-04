import { EventHistoryClient } from "@/components/history/event-history-client";

function capitalize(str: string) {
    if (!str) return '';
    return str.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export default function HistoryPage({ params }: { params: { warehouseId: string } }) {
  const warehouseName = capitalize(params.warehouseId);

  return (
    <EventHistoryClient warehouseId={params.warehouseId} warehouseName={warehouseName} />
  );
}
