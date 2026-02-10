'use client';

import type { InventoryItem, Unit } from '@/lib/types';
import { ItemCard } from '@/components/inventory/item-card';
import { useLanguage } from '@/context/language-provider';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
} from "@/components/ui/accordion";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from 'lucide-react';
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
    const category = item.category || t('warehouse.uncategorized');
    if (!acc[category]) {
      acc[category] = {};
    }
    const baseName = item.itemName;
    if (!acc[category][baseName]) {
      acc[category][baseName] = [];
    }
    acc[category][baseName].push(item);
    return acc;
  }, {} as Record<string, Record<string, InventoryItem[]>>);

  const categories = Object.keys(groupedItems).sort();
  
  const defaultActiveCategory = categories.length > 0 ? categories[0] : undefined;

  return (
    <ScrollArea className="h-full">
      <Accordion type="single" collapsible defaultValue={defaultActiveCategory} className="w-full space-y-2 pr-4">
          {categories.map(category => {
              const categoryItems = Object.values(groupedItems[category]).flat();
              const categoryItemIds = categoryItems.map(item => item.id);
              const categorySelectedCount = categoryItemIds.filter(id => selectedItems.includes(id)).length;
              const isAllSelected = categoryItems.length > 0 && categorySelectedCount === categoryItemIds.length;
              const isPartiallySelected = categorySelectedCount > 0 && categorySelectedCount < categoryItemIds.length;

              return (
                  <AccordionItem value={category} key={category} className="border rounded-lg overflow-hidden bg-card">
                       <AccordionPrimitive.Header className="flex items-center px-4 py-3">
                            <Checkbox
                                checked={isAllSelected || isPartiallySelected}
                                data-state={isPartiallySelected ? 'indeterminate' : (isAllSelected ? 'checked' : 'unchecked')}
                                onClick={(e) => e.stopPropagation()}
                                onCheckedChange={() => {
                                    onSelectCategory(categoryItems, !isAllSelected);
                                }}
                                className="mr-3"
                            />
                            <AccordionPrimitive.Trigger className="flex flex-1 items-center justify-between font-medium transition-all hover:no-underline [&[data-state=open]>svg]:rotate-180">
                                <div className="flex items-center gap-3">
                                    <h4 className="text-base font-semibold">{category}</h4>
                                    <Badge variant="secondary">{Object.keys(groupedItems[category]).length}</Badge>
                                </div>
                                <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" />
                            </AccordionPrimitive.Trigger>
                      </AccordionPrimitive.Header>
                      <AccordionContent className="p-4 border-t space-y-4 bg-muted/20">
                          {Object.keys(groupedItems[category]).sort().map(baseName => {
                              const variants = groupedItems[category][baseName];
                              const totalQuantity = variants.reduce((sum, v) => sum + v.qty, 0);
                              const allUnitsSame = variants.every(v => v.unit === variants[0]?.unit);
                              const displayUnit = allUnitsSame ? variants[0]?.unit : '';

                              return (
                                  <Card key={baseName} className="bg-card">
                                      <CardHeader className="p-4">
                                          <div className="flex justify-between items-start">
                                              <div>
                                                  <CardTitle className="text-xl">{baseName}</CardTitle>
                                                  <CardDescription>
                                                      Total en stock: {totalQuantity} {displayUnit}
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
