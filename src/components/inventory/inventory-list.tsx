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
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';


interface InventoryListProps {
  items: InventoryItem[];
  warehouseName: string;
  warehouseId: string;
  userRole: 'Admin' | 'Employé';
  units: Unit[];
  allItems: InventoryItem[];
  selectedItems: string[];
  onSelectItem: (itemId: string) => void;
  onSelectCategory: (categoryItems: InventoryItem[], isSelected: boolean) => void;
}

export function InventoryList({ items, warehouseName, warehouseId, userRole, units, allItems, selectedItems, onSelectItem, onSelectCategory }: InventoryListProps) {
  const { t } = useLanguage();

  const groupedItems = items.reduce((acc, item) => {
    const category = item.category || t('warehouse.uncategorized');
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, InventoryItem[]>);

  const categories = Object.keys(groupedItems).sort();
  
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

  return (
    <ScrollArea className="h-full">
      <Accordion type="multiple" className="w-full space-y-2 pr-4">
          {categories.map(category => {
              const categoryItems = groupedItems[category];
              const categoryItemIds = categoryItems.map(item => item.id);
              const categorySelectedCount = categoryItemIds.filter(id => selectedItems.includes(id)).length;
              const isAllSelected = categoryItems.length > 0 && categorySelectedCount === categoryItemIds.length;
              const isPartiallySelected = categorySelectedCount > 0 && categorySelectedCount < categoryItemIds.length;
              
              const aggregatedItems = categoryItems.reduce((acc, item) => {
                  const baseName = item.itemName;
                  if (!acc[baseName]) {
                      acc[baseName] = [];
                  }
                  acc[baseName].push(item);
                  return acc;
              }, {} as Record<string, InventoryItem[]>);


              const totalGroupQty = Object.values(aggregatedItems).flatMap(v => v).reduce((sum, item) => sum + item.qty, 0);
              const totalGroupValue = Object.values(aggregatedItems).flatMap(v => v).reduce((sum, item) => sum + item.qty * item.pmp, 0);
              const groupPMP = totalGroupQty > 0 ? totalGroupValue / totalGroupQty : 0;


              return (
                  <AccordionItem value={category} key={category} className="border rounded-lg overflow-hidden bg-card">
                      <AccordionTrigger className="p-0 hover:no-underline focus:no-underline">
                          <div className="flex items-center w-full px-4 py-3">
                              <div className="pr-3" onClick={(e) => e.stopPropagation()}>
                                  <Checkbox
                                      checked={isAllSelected || isPartiallySelected}
                                      onCheckedChange={() => onSelectCategory(categoryItems, !isAllSelected)}
                                      data-state={isPartiallySelected ? 'indeterminate' : (isAllSelected ? 'checked' : 'unchecked')}
                                      aria-label={`Select all items in ${category}`}
                                  />
                              </div>
                              <div className="flex flex-1 items-center gap-3">
                                  <h4 className="text-base font-semibold">{category}</h4>
                                  <Badge variant="secondary">{Object.keys(aggregatedItems).length}</Badge>
                              </div>
                          </div>
                      </AccordionTrigger>
                      <AccordionContent className="p-4 border-t space-y-4 bg-muted/20">
                          {Object.keys(aggregatedItems).sort().map(baseName => {
                              const variants = aggregatedItems[baseName];
                              const groupTotalQuantity = variants.reduce((sum, v) => sum + v.qty, 0);
                              const groupTotalValue = variants.reduce((sum, v) => sum + v.qty * v.pmp, 0);
                              const groupAggregatedPMP = groupTotalQuantity > 0 ? groupTotalValue / groupTotalQuantity : 0;
                              
                              return (
                                  <Card key={baseName} className="bg-card">
                                      <CardHeader className="p-4">
                                          <div className="flex justify-between items-start">
                                              <div>
                                                  <CardTitle className="text-xl">{baseName}</CardTitle>
                                                  <CardDescription>
                                                      Total en stock: {groupTotalQuantity} | PMP: {groupAggregatedPMP.toFixed(2)} DA
                                                  </CardDescription>
                                              </div>
                                          </div>
                                      </CardHeader>
                                      <CardContent className="p-4 pt-0 grid grid-cols-1 gap-4">
                                          {variants.map(item => (
                                              <ItemCard 
                                                key={item.id} 
                                                item={item} 
                                                warehouseName={warehouseName} 
                                                warehouseId={warehouseId} 
                                                userRole={userRole} 
                                                units={units} 
                                                allItems={allItems}
                                                isSelected={selectedItems.includes(item.id)}
                                                onSelectItem={onSelectItem}
                                              />
                                          ))}
                                      </CardContent>
                                  </Card>
                              )
                          })}
                      </AccordionContent>
                  </AccordionItem>
              )
          })}
      </Accordion>
    </ScrollArea>
  );
}
