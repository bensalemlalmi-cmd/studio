'use client';

import React from 'react';
import type { CountedItemForReport } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { FileDown, Printer } from 'lucide-react';
import { format } from 'date-fns';
import * as xlsx from 'xlsx';

interface InventoryWorksheetPrintProps {
  groupedItems: {
    categoryName: string;
    items: CountedItemForReport[];
  }[];
  warehouseName: string;
}

export function InventoryWorksheetPrint({ groupedItems, warehouseName }: InventoryWorksheetPrintProps) {
    const { t } = useLanguage();

    const handleExportToExcel = () => {
        const flatItems = groupedItems.flatMap(group => 
            group.items.map(item => ({ ...item, category: group.categoryName }))
        );

        let itemCounter = 0;
        const worksheetData = flatItems.map(item => {
            itemCounter++;
            return {
                'N°': itemCounter,
                [t('itemForm.categoryLabel')]: item.category,
                [t('inventoryCount.thDesignation')]: item.name,
                [t('inventoryCount.thSystemQty')]: item.systemQty,
                [t('itemForm.unitLabel')]: item.unit,
                [t('inventoryCount.thCountedQty')]: '', // Empty for manual entry
                [t('itemForm.notesLabel')]: '', // Empty for manual entry
            }
        });

        const ws = xlsx.utils.json_to_sheet(worksheetData);
        
        ws['!cols'] = [
            { wch: 5 },  // N°
            { wch: 25 }, // Category
            { wch: 40 }, // Designation
            { wch: 15 }, // System Qty
            { wch: 10 }, // Unit
            { wch: 15 }, // Counted Qty
            { wch: 30 }, // Notes
        ];
        
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, `Inventaire ${warehouseName}`);

        const fileName = `Fiche_Inventaire_${warehouseName.replace(/ /g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`;
        xlsx.writeFile(wb, fileName);
    };

    const handlePrint = () => {
        const printWindow = window.open('', '', 'height=800,width=800');
        if (!printWindow) return;

        let tableContent = '';
        let itemCounter = 0;

        groupedItems.forEach(group => {
            tableContent += `
                <tr class="category-row">
                    <td colspan="5">${group.categoryName}</td>
                </tr>
            `;

            group.items.forEach(item => {
                itemCounter++;
                tableContent += `
                    <tr>
                        <td class="center">${itemCounter}</td>
                        <td>${item.name}</td>
                        <td class="center">${item.systemQty} ${item.unit}</td>
                        <td style="height: 30px;"></td>
                        <td></td>
                    </tr>
                `;
            });
        });

        printWindow.document.write(`
            <html>
                <head>
                    <title>Fiche d'Inventaire - ${warehouseName}</title>
                    <style>
                        body { font-family: sans-serif; font-size: 12px; margin: 20px; direction: ltr; }
                        table { width: 100%; border-collapse: collapse; text-align: left; }
                        th, td { border: 1px solid black; padding: 8px; }
                        th { background-color: #f2f2f2; text-align: center; }
                        h1, p { text-align: center; }
                        .center { text-align: center; }
                        .category-row > td {
                            background-color: #e0e0e0;
                            font-weight: bold;
                            padding: 6px 8px;
                        }
                    </style>
                </head>
                <body>
                    <h1>Fiche d'Inventaire</h1>
                    <p><strong>Magasin:</strong> ${warehouseName}</p>
                    <p><strong>Date:</strong> ${format(new Date(), 'dd/MM/yyyy')}</p>
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 5%;">${'N°'}</th>
                                <th style="width: 50%;">${t('inventoryCount.thDesignation')}</th>
                                <th style="width: 15%;">${t('inventoryCount.thSystemQty')}</th>
                                <th style="width: 15%;">${t('inventoryCount.thCountedQty')}</th>
                                <th style="width: 15%;">${t('itemForm.notesLabel')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableContent}
                        </tbody>
                    </table>
                </body>
            </html>
        `);
        printWindow.document.close();
        setTimeout(() => {
            printWindow.focus();
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    return (
        <div className="flex items-center gap-2">
             <Button onClick={handlePrint} variant="outline">
                <Printer className="mr-2 h-4 w-4" />
                {t('deliveryNote.print')}
            </Button>
            <Button onClick={handleExportToExcel} variant="outline">
                <FileDown className="mr-2 h-4 w-4" />
                {t('inventoryCount.printWorksheet')}
            </Button>
        </div>
    );
}
