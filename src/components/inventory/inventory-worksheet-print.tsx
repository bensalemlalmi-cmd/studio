'use client';

import React from 'react';
import type { CountedItemForReport } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { FileDown, Printer } from 'lucide-react';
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

    const handlePrint = () => {
        const printWindow = window.open('', '', 'height=800,width=800');
        if (!printWindow) return;

        let tableContent = '';
        items.forEach(item => {
            tableContent += `
                <tr>
                    <td style="padding: 8px; border: 1px solid #ddd;">${item.name} (${item.category})</td>
                    <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${item.systemQty} ${item.unit}</td>
                    <td style="padding: 8px; border: 1px solid #ddd; height: 30px;"></td>
                    <td style="padding: 8px; border: 1px solid #ddd;"></td>
                </tr>
            `;
        });

        printWindow.document.write(`
            <html>
                <head>
                    <title>Fiche d'Inventaire - ${warehouseName}</title>
                    <style>
                        body { font-family: sans-serif; font-size: 12px; margin: 20px; text-align: right; direction: rtl; }
                        table { width: 100%; border-collapse: collapse; }
                        th, td { border: 1px solid black; padding: 8px; text-align: right; }
                        th { background-color: #f2f2f2; text-align: center; }
                        h1, p { text-align: center; }
                    </style>
                </head>
                <body>
                    <h1>Fiche d'Inventaire</h1>
                    <p><strong>Magasin:</strong> ${warehouseName}</p>
                    <p><strong>Date:</strong> ${format(new Date(), 'dd/MM/yyyy')}</p>
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 50%;">${t('inventoryCount.thDesignation')}</th>
                                <th>${t('inventoryCount.thSystemQty')}</th>
                                <th>${t('inventoryCount.thCountedQty')}</th>
                                <th>${t('itemForm.notesLabel')}</th>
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
