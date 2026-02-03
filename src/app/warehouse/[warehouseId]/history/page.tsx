import { getInventoryByWarehouse, getStoreByName, getDeliveryNotes, getCancellationNotes, getInventoryCounts } from "@/lib/data";
import { EventHistoryClient } from "@/components/history/event-history-client";
import { notFound } from "next/navigation";
import type { DeliveryNoteItem, WarehouseEvent } from "@/lib/types";


export default async function HistoryPage({ params }: { params: { warehouseId: string } }) {
  const store = await getStoreByName(params.warehouseId);
  if (!store) notFound();

  const inventoryForWarehouse = await getInventoryByWarehouse(params.warehouseId);
  const allDeliveryNotes = await getDeliveryNotes();
  const allCancellationNotes = await getCancellationNotes();
  const allInventoryCounts = await getInventoryCounts();
  
  const warehouseSlug = store.store_name.toLowerCase().replace(/ /g, '-');
  const warehouseName = store.store_name;

  const events: WarehouseEvent[] = [];

  // "Sortie" events from delivery notes for the current warehouse
  allDeliveryNotes.forEach(note => {
    if (note.status === 'valid' || note.status === 'partially-cancelled') {
        (note.items || []).forEach((item: DeliveryNoteItem) => {
            if (item.inventoryItem.warehouse.toLowerCase().replace(/ /g, '-') === warehouseSlug) {
                events.push({
                    date: new Date(note.date),
                    type: 'Sortie',
                    description: `${item.quantity} x ${item.inventoryItem.item_name} (${item.inventoryItem.category})`,
                    details: `Bon de Sortie N°: ${note.id} | Bénéficiaire: ${note.beneficiary}`,
                });
            }
        });
    }
  });

  // "Retour" events from cancellation notes
  allCancellationNotes.forEach(note => {
    if (note.warehouseId === params.warehouseId) {
        const itemsSummary = (note.itemsReturned || []).map(i => `${i.quantity} x ${i.inventoryItem.item_name}`).join(', ');
         events.push({
            date: new Date(note.date),
            type: 'Entrée',
            description: `Retour pour Bon de Sortie N°: ${note.originalNoteId}`,
            details: itemsSummary || `Motif: ${note.reason}`,
        });
    }
  });
  
  // "Ajustement" events from inventory counts
  allInventoryCounts.forEach(count => {
    if (count && count.warehouseName === warehouseName) {
         events.push({
            date: new Date(count.date),
            type: 'Ajustement',
            description: `Ajustement d'inventaire N°: ${count.id}`,
            details: `${Array.isArray(count.items) ? count.items.length : 0} article(s) ajusté(s).`,
        });
    }
  });

  // "Entrée" events from inventory item creation for the current warehouse
  inventoryForWarehouse.forEach(item => {
    events.push({
      date: new Date(item.entry_date),
      type: 'Entrée',
      description: `Article "${item.item_name}" (${item.category}) entré en stock`,
      details: `Fournisseur: ${item.supplier || 'N/A'} | Réf: ${item.ref || 'N/A'}`,
    });
  });

  // Sort events by date, most recent first
  events.sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <EventHistoryClient events={events} />
  );
}
