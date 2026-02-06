'use client';

import type { InventoryItem, Unit } from '@/lib/types';
import { ItemCard } from '@/components/inventory/item-card';
import { useLanguage } from '@/context/language-provider';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from '@/components/ui/badge';
import React from 'react';

const normalize = (str: string) => {
    if (!str) return '';
    return str.trim().charAt(0).toUpperCase() + str.trim().slice(1).toLowerCase();
};

interface InventoryListProps {
  items: InventoryItem[];
  warehouseName: string;
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
  allItems: InventoryItem[];
}

export function InventoryList({ items, warehouseName, warehouseId, userRole, units, allItems }: InventoryListProps) {
  const { t } = useLanguage();

  if (items.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border border-dashed shadow-sm py-24">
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
    const category = normalize(item.category) || t('warehouse.uncategorized');
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, InventoryItem[]>);

  const categories = Object.keys(groupedItems).sort();
  
  const defaultActiveCategory = categories.length > 0 ? categories[0] : undefined;

  return (
    <Accordion type="single" collapsible defaultValue={defaultActiveCategory} className="w-full space-y-2">
        {categories.map(category => (
            <AccordionItem value={category} key={category} className="border rounded-lg overflow-hidden bg-card">
                <AccordionTrigger className="hover:no-underline px-4 py-3">
                    <div className="flex items-center gap-3">
                        <h4 className="text-base font-semibold">{category}</h4>
                        <Badge variant="secondary">{groupedItems[category].length}</Badge>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <div className="grid grid-cols-1 gap-4 px-4 pb-4 pt-2 border-t">
                        {groupedItems[category].map(item => (
                            <ItemCard key={item.id} item={item} warehouseName={warehouseName} warehouseId={warehouseId} userRole={userRole} units={units} allItems={allItems} />
                        ))}
                    </div>
                </AccordionContent>
            </AccordionItem>
        ))}
    </Accordion>
  );
}
