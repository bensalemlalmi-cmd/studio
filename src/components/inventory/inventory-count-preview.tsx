'use client';

import React, { useState } from 'react';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import type { InventoryCountReport } from '@/lib/types';
import * as xlsx from 'xlsx';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

export function InventoryCountPreview({ report }: { report: InventoryCountReport }) {
    const { t } = useLanguage();
    const [showPrices, setShowPrices] = useState(true);

    const getGenericItemName = (name: string) => name.split(' - ')[0];

    const handlePrint = () => {
        const printContentEl = document.getElementById('print-area-inventory-count');
        if (!printContentEl) return;

        const printWindow = window.open('', '', 'height=800,width=800');
        if (!printWindow) return;
        
        printWindow.document.write('<html><head><title>Procès-verbal de l\'inventaire</title>');
        printWindow.document.write(`
          <style>
            body { font-family: 'Times New Roman', Times, serif; margin: 20px; font-size: 12px; direction: ltr; }
            .header { text-align: center; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 20px; font-weight: bold; }
            .header p { margin: 2px 0; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid black; padding: 5px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; text-align: center; }
            td.center { text-align: center; }
            td.right { text-align: right; }
            td.bold { font-weight: bold; }
            .total { text-align: right; font-weight: bold; font-size: 14px; margin-top: 20px; }
            @media print {
                body { -webkit-print-color-adjust: exact; }
                #print-button-inventory-count { display: none; }
            }
          </style>
        `);
        
        const contentClone = printContentEl.cloneNode(true) as HTMLElement;
        const table = contentClone.querySelector('table');
        if (table && !showPrices) {
            const priceIndices = [4, 5]; // PMP and Total Value
            table.querySelectorAll('tr').forEach(row => {
                priceIndices.forEach(index => {
                    row.cells[index]?.remove();
                });
            });
            contentClone.querySelector('.total')?.remove();
        }

        printWindow.document.write('</head><body>');
        printWindow.document.write(contentClone.innerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        
        setTimeout(() => {
            printWindow.focus();
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    const handleExportToExcel = () => {
        const itemsWithDifference = report.items.filter(item => item.difference !== 0);
        let data;
        let headers: string[];

        if (showPrices) {
            headers = [
                t('inventoryCount.thDesignation'),
                t('itemForm.unitLabel'),
                t('inventoryCount.thSystemQty'),
                t('inventoryCount.thCountedQty'),
                t('inventoryCount.thDifference'),
                'PMP (DA)',
                'Valeur Écart (DA)',
            ];
            data = itemsWithDifference.map(item => ({
                [headers[0]]: getGenericItemName(item.name),
                [headers[1]]: item.unit,
                [headers[2]]: item.systemQty,
                [headers[3]]: item.countedQty,
                [headers[4]]: item.difference > 0 ? `+${item.difference}` : item.difference,
                [headers[5]]: item.pmp.toFixed(2),
                [headers[6]]: (item.difference * item.pmp).toFixed(2),
            }));
        } else {
            headers = [
                t('inventoryCount.thDesignation'),
                t('itemForm.unitLabel'),
                t('inventoryCount.thSystemQty'),
                t('inventoryCount.thCountedQty'),
                t('inventoryCount.thDifference'),
            ];
            data = itemsWithDifference.map(item => ({
                [headers[0]]: getGenericItemName(item.name),
                [headers[1]]: item.unit,
                [headers[2]]: item.systemQty,
                [headers[3]]: item.countedQty,
                [headers[4]]: item.difference > 0 ? `+${item.difference}` : item.difference,
            }));
        }

        const ws = xlsx.utils.json_to_sheet(itemsWithDifference.length > 0 ? data : [{"Aucun écart constaté lors de l'inventaire.": ""}], { header: headers });
        ws['!cols'] = showPrices 
            ? [ { wch: 40 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 } ]
            : [ { wch: 40 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 15 } ];

        const wb = xlsx.utils.book_new();
        
        const title = t('inventoryCount.previewTitle');
        const warehouse = `${t('inventoryCount.previewWarehouse')}: ${report.warehouseName}`;
        const date = `${t('inventoryCount.previewDate')}: ${format(report.date, 'dd/MM/yyyy')}`;
        
        xlsx.utils.sheet_add_aoa(ws, [ [title], [warehouse], [date], [] ], { origin: "A1" });
        if (showPrices && itemsWithDifference.length > 0) {
            xlsx.utils.sheet_add_aoa(ws, [ [], ["Valeur Totale de l'Écart (DA):", report.totalDifferenceValue.toFixed(2)] ], { origin: `A${data.length + 5}` });
        }
        
        xlsx.utils.book_append_sheet(wb, ws, "Rapport d'Inventaire");
        xlsx.writeFile(wb, `Inventaire_${report.warehouseName.replace(/ /g, '_')}_${format(report.date, 'yyyy-MM-dd')}.xlsx`);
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
                            <th>PMP (DA)</th>
                            <th>Valeur Écart (DA)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {itemsWithDifference.length > 0 ? itemsWithDifference.map((item, index) => (
                            <tr key={index}>
                                <td>{getGenericItemName(item.name)}</td>
                                <td className="center">{item.unit}</td>
                                <td className="center">{item.systemQty}</td>
                                <td className="center bold">{item.countedQty}</td>
                                <td className="center bold">{item.difference > 0 ? `+${item.difference}` : item.difference}</td>
                                <td className="right">{item.pmp.toFixed(2)}</td>
                                <td className="right bold">{(item.difference * item.pmp).toFixed(2)}</td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={showPrices ? 7 : 5} className="center">{t('inventoryCount.previewNoDifference')}</td>
                            </tr>
                        )}
                    </tbody>
                </table>
                {itemsWithDifference.length > 0 && (
                    <div className="total">
                        <p>Valeur Totale de l'Écart: {report.totalDifferenceValue.toFixed(2)} DA</p>
                    </div>
                )}
            </div>
            <div className="flex justify-between items-center pt-6 gap-2">
                 <div className="flex items-center space-x-2">
                    <Checkbox id="show-prices-inv" checked={showPrices} onCheckedChange={(checked) => setShowPrices(Boolean(checked))} />
                    <Label htmlFor="show-prices-inv">{t('general.showPrices')}</Label>
                </div>
                <div className='flex gap-2'>
                    <Button onClick={handleExportToExcel} variant="outline">
                        <FileDown className="mr-2 h-4 w-4" />
                        Exporter Excel
                    </Button>
                    <Button onClick={handlePrint} id="print-button-inventory-count">
                        <Printer className="mr-2 h-4 w-4" />
                        {t('deliveryNote.print')}
                    </Button>
                </div>
            </div>
        </div>
    );
}
