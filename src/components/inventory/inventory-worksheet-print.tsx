'use client';

import React from 'react';
import type { CountedItemForReport } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { FileDown } from 'lucide-react';
import { format } from 'date-fns';
import * as xlsx from 'xlsx';

export function InventoryWorksheetPrint({ items, warehouseName }: { items: CountedItemForReport[], warehouseName: string }) {
    const { t } = useLanguage();

    const handleExportToExcel = () => {
        const worksheetData = items.map(item => ({
            [t('inventoryCount.thDesignation')]: item.name,
            [t('itemForm.categoryLabel')]: item.category,
            [t('itemForm.unitLabel')]: item.unit,
            [t('inventoryCount.thSystemQty')]: item.systemQty,
            [t('inventoryCount.thCountedQty')]: '', // Empty for manual entry
            [t('itemForm.notesLabel')]: '', // Empty for manual entry
        }));

        const ws = xlsx.utils.json_to_sheet(worksheetData);
        
        // Adjust column widths
        ws['!cols'] = [
            { wch: 40 }, // Designation
            { wch: 20 }, // Category
            { wch: 10 }, // Unit
            { wch: 15 }, // System Qty
            { wch: 15 }, // Counted Qty
            { wch: 30 }, // Notes
        ];
        
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, `Inventaire ${warehouseName}`);

        const fileName = `Fiche_Inventaire_${warehouseName.replace(/ /g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
        xlsx.writeFile(wb, fileName);
    };

    return (
        <Button onClick={handleExportToExcel} variant="outline">
            <FileDown className="mr-2 h-4 w-4" />
            {t('inventoryCount.printWorksheet')}
        </Button>
    );
}
