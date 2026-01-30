'use client';

import type { InventoryItem, Unit } from '@/lib/types';
import { ItemCard } from '@/components/inventory/item-card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '@/context/language-provider';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from '@/components/ui/badge';
import React, { useState, useEffect } from 'react';

interface InventoryListProps {
  items: InventoryItem[];
  warehouseName: string;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
  allItems: InventoryItem[];
}

export function InventoryList({ items, warehouseName, userRole, units, allItems }: InventoryListProps) {
  const { t } = useLanguage();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (items.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border border-dashed shadow-sm">
        <div className="flex flex-col items-center gap-1 text-center">
          <h3 className="text-2xl font-bold tracking-tight">{t('warehouse.noItemsFoundTitle')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('warehouse.noItemsFoundDesc')}
          </p>
        </div>
      </div>
    );
  }

  const groupedItems = items.reduce((acc, item) => {
    const category = item.category || t('warehouse.uncategorized');
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, InventoryItem[]>);

  const categories = Object.keys(groupedItems).sort();

  return (
    <ScrollArea className="h-full">
      <div className="pr-4">
        {isClient ? (
            <Accordion type="single" collapsible defaultValue={categories[0]} className="w-full space-y-2">
                <AnimatePresence>
                {categories.map(category => (
                    <motion.div
                        key={category}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                    >
                        <AccordionItem value={category} className="border rounded-lg overflow-hidden bg-card">
                            <AccordionTrigger className="hover:no-underline px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <h4 className="text-base font-semibold">{category}</h4>
                                    <Badge variant="secondary">{groupedItems[category].length}</Badge>
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="grid grid-cols-1 gap-4 px-4 pb-4 pt-2 border-t">
                                    {groupedItems[category].map(item => (
                                        <ItemCard key={item.id} item={item} warehouseName={warehouseName} userRole={userRole} units={units} allItems={allItems} />
                                    ))}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    </motion.div>
                ))}
                </AnimatePresence>
            </Accordion>
        ) : null}
      </div>
    </ScrollArea>
  );
}
