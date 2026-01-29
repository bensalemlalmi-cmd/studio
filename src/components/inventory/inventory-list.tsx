'use client';

import type { InventoryItem } from '@/lib/types';
import { ItemCard } from '@/components/inventory/item-card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '@/context/language-provider'; // Add

interface InventoryListProps {
  items: InventoryItem[];
  warehouseName: string;
}

export function InventoryList({ items, warehouseName }: InventoryListProps) {
  const { t } = useLanguage(); // Add

  if (items.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
        <div className="flex flex-col items-center gap-1 text-center">
          <h3 className="text-2xl font-bold tracking-tight">{t('warehouse.noItemsFoundTitle')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('warehouse.noItemsFoundDesc')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-14rem)]">
        <div className="grid grid-cols-1 gap-4 pr-4">
            <AnimatePresence>
            {items.map(item => (
                 <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                >
                    <ItemCard item={item} warehouseName={warehouseName} />
                </motion.div>
            ))}
            </AnimatePresence>
        </div>
    </ScrollArea>
  );
}
