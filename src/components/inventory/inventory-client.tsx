'use client';

import { useState } from 'react';
import type { InventoryItem } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { InventoryList } from '@/components/inventory/inventory-list';
import { ItemFormDialog } from '@/components/inventory/item-form';
import { Button } from '@/components/ui/button';
import { Search, PlusCircle } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';

interface InventoryClientProps {
  initialItems: InventoryItem[];
  warehouseName: string;
  userRole: 'Admin' | 'Employé';
}

export function InventoryClient({ initialItems, warehouseName, userRole }: InventoryClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const { t } = useLanguage();

  const filteredItems = initialItems.filter(item =>
    item.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.barcode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.ref?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.supplier?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder={t('warehouse.searchPlaceholder')}
            className="w-full pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <ItemFormDialog warehouseName={warehouseName} userRole={userRole}>
            <Button className="hidden sm:flex items-center gap-2 bg-accent hover:bg-accent/90">
                <PlusCircle className="h-4 w-4" />
                {t('warehouse.addItem')}
            </Button>
        </ItemFormDialog>
      </div>
      
      <div className="flex-1 min-h-0">
        <InventoryList items={filteredItems} warehouseName={warehouseName} userRole={userRole} />
      </div>
    </div>
  );
}
