'use client';

import React from 'react';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { format } from 'date-fns';
import type { InventoryCountReport } from '@/lib/types';

export function InventoryCountPreview({ report }: { report: InventoryCountReport }) {
    const { t } = useLanguage();

    const handlePrint = () => {
        const printContent = document.getElementById('print-area-inventory-count');
        if (!printContent) return;

        const printWindow = window.open('', '', 'height=800,width=800');
        if (!printWindow) return;
        
        printWindow.document.write('<html><head><title>Procès-verbal de l\'inventaire</title>');
        printWindow.document.write(`
          <style>
            body { font-family: 'Times New Roman', Times, serif; margin: 20px; font-size: 12px; }
            .header { text-align: center; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 20px; font-weight: bold; }
            .header p { margin: 2px 0; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid black; padding: 5px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; text-align: center; }
            td.center { text-align: center; }
            td.bold { font-weight: bold; }
            @media print {
                body { -webkit-print-color-adjust: exact; }
                #print-button-inventory-count { display: none; }
            }
          </style>
        `);
        printWindow.document.write('</head><body>');
        printWindow.document.write(printContent.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.focus();
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const itemsWithDifference = report.items.filter(item => item.difference !== 0);

    return (
        <div className="p-6">
            <div id="print-area-inventory-count" className="bg-white text-black text-sm p-8 rounded shadow-lg max-h-[70vh] overflow-y-auto">
                <div className="header">
                    <h1>{t('inventoryCount.previewTitle')}</h1>
                    <p>{t('inventoryCount.previewWarehouse')}: {report.warehouseName}</p>
                    <p>{t('inventoryCount.previewDate')}: {format(report.date, 'dd/MM/yyyy')}</p>
                </div>

                <table className="w-full border-collapse border border-gray-400">
                    <thead>
                        <tr className="bg-gray-200">
                            <th>{t('inventoryCount.thDesignation')}</th>
                            <th>{t('itemForm.unitLabel')}</th>
                            <th>{t('inventoryCount.thSystemQty')}</th>
                            <th>{t('inventoryCount.thCountedQty')}</th>
                            <th>{t('inventoryCount.thDifference')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {itemsWithDifference.length > 0 ? itemsWithDifference.map((item, index) => (
                            <tr key={index}>
                                <td>{item.name}</td>
                                <td className="center">{item.unit}</td>
                                <td className="center">{item.systemQty}</td>
                                <td className="center bold">{item.countedQty}</td>
                                <td className="center bold">{item.difference > 0 ? `+${item.difference}` : item.difference}</td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={5} className="center">{t('inventoryCount.previewNoDifference')}</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-end pt-6">
                <Button onClick={handlePrint} id="print-button-inventory-count">
                    <Printer className="mr-2 h-4 w-4" />
                    {t('deliveryNote.print')}
                </Button>
            </div>
        </div>
    );
}
