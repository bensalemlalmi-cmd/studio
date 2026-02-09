'use client';

import React, { useState } from 'react';
import type { Report } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import * as xlsx from 'xlsx';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface ReportPreviewProps {
  report: Report;
}

export function ReportPreview({ report }: ReportPreviewProps) {
  const { t } = useLanguage();
  const [showPrices, setShowPrices] = useState(true);

  const getGenericItemName = (name: string) => name.split(' - ')[0];

  const handlePrint = () => {
    const printContentEl = document.getElementById('print-area-report');
    if (!printContentEl) return;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (!printWindow) return;
    
    printWindow.document.write('<html><head><title>Rapport de Consommation</title>');
    printWindow.document.write(`
      <style>
        body { font-family: 'Times New Roman', Times, serif; margin: 20px; font-size: 12px; }
        .header { text-align: center; margin-bottom: 20px; }
        .header h1 { margin: 0; font-size: 20px; font-weight: bold; }
        .header p { margin: 2px 0; }
        .info { margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid black; padding: 5px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        .total { text-align: right; font-weight: bold; font-size: 14px; margin-top: 20px; }
        @media print {
            body { -webkit-print-color-adjust: exact; }
            #print-button-report { display: none; }
        }
      </style>
    `);
    
    const contentClone = printContentEl.cloneNode(true) as HTMLElement;
    const table = contentClone.querySelector('table');
    if (table && !showPrices) {
        // Price columns are at index 2 and 3
        table.querySelectorAll('tr').forEach(row => {
            row.cells[3]?.remove();
            row.cells[2]?.remove();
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
    const headers = [
        t('deliveryNote.designation'),
        t('warehouse.quantity'),
        ...(showPrices ? ["Prix U. (DA)", "Prix T. (DA)"] : []),
        t('deliveryNote.vehicleReg'),
        t('deliveryNote.beneficiary'),
        "Bon de Sortie",
        "Date Sortie",
    ];

    const data = report.items.map(item => {
      const row: any = {};
      row[t('deliveryNote.designation')] = getGenericItemName(item.itemName);
      row[t('warehouse.quantity')] = `${item.quantity} ${item.unit}`;
      if (showPrices) {
        row["Prix U. (DA)"] = item.price.toFixed(2);
        row["Prix T. (DA)"] = item.totalPrice.toFixed(2);
      }
      row[t('deliveryNote.vehicleReg')] = item.vehicleRegistration;
      row[t('deliveryNote.beneficiary')] = item.beneficiary;
      row["Bon de Sortie"] = item.deliveryNoteId;
      row["Date Sortie"] = format(new Date(item.deliveryNoteDate), 'dd/MM/yy');
      return row;
    });
    
    const ws = xlsx.utils.json_to_sheet(data, { header: headers });
    
    ws['!cols'] = showPrices 
        ? [ { wch: 40 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 15 } ]
        : [ { wch: 40 }, { wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 15 } ];

    const headerRows = [
        ["Rapport de Consommation"],
        [`Magasin: ${report.warehouseName}`],
        [`Période du ${format(report.startDate, 'dd/MM/yyyy')} au ${format(report.endDate, 'dd/MM/yyyy')}`],
        [`Filtré par: ${getFilterTypeTranslation()} - ${report.filter.value}`],
        [],
    ];

    xlsx.utils.sheet_add_aoa(ws, headerRows, { origin: "A1" });
    if (showPrices) {
         xlsx.utils.sheet_add_aoa(ws, [["Total Consommation (DA):", report.totalConsumptionValue.toFixed(2)]], { origin: "A" + (headerRows.length + data.length + 2) });
    }
    
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, "Rapport");
    xlsx.writeFile(wb, `Rapport_Consommation_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const getFilterTypeTranslation = () => {
      switch (report.filter.type) {
          case 'item': return t('reports.filterItem');
          case 'vehicle': return t('reports.filterVehicle');
          case 'beneficiary': return t('reports.filterBeneficiary');
          default: return t('reports.filterWarehouse');
      }
  }

  return (
    <div className="p-6">
        <div id="print-area-report" className="bg-white text-black text-sm p-8 rounded shadow-lg max-h-[70vh] overflow-y-auto">
            <div className="header">
                <h1>Rapport de Consommation</h1>
                <p>Magasin: {report.warehouseName}</p>
                <p>Période du {format(report.startDate, 'dd/MM/yyyy')} au {format(report.endDate, 'dd/MM/yyyy')}</p>
                <p>Filtré par: {getFilterTypeTranslation()} - {report.filter.value}</p>
            </div>

            <table className="w-full border-collapse border border-gray-400">
                <thead>
                <tr className="bg-gray-200">
                    <th>{t('deliveryNote.designation')}</th>
                    <th>{t('warehouse.quantity')}</th>
                    <th>Prix U. (DA)</th>
                    <th>Prix T. (DA)</th>
                    <th>{t('deliveryNote.vehicleReg')}</th>
                    <th>{t('deliveryNote.beneficiary')}</th>
                    <th>Bon de Sortie</th>
                    <th>Date Sortie</th>
                </tr>
                </thead>
                <tbody>
                {report.items.map((item, index) => (
                    <tr key={index}>
                        <td>{getGenericItemName(item.itemName)}</td>
                        <td style={{textAlign: 'center'}}>{item.quantity} {item.unit}</td>
                        <td style={{textAlign: 'right'}}>{item.price.toFixed(2)}</td>
                        <td style={{textAlign: 'right'}}>{item.totalPrice.toFixed(2)}</td>
                        <td>{item.vehicleRegistration}</td>
                        <td>{item.beneficiary}</td>
                        <td style={{textAlign: 'center'}}>{item.deliveryNoteId}</td>
                        <td style={{textAlign: 'center'}}>{format(new Date(item.deliveryNoteDate), 'dd/MM/yy')}</td>
                    </tr>
                ))}
                </tbody>
            </table>
             <div className="total">
                <p>Total Consommation: {report.totalConsumptionValue.toFixed(2)} DA</p>
            </div>
        </div>
        <div className="flex justify-between items-center pt-6 gap-2">
            <div className="flex items-center space-x-2">
                <Checkbox id="show-prices-rep" checked={showPrices} onCheckedChange={(checked) => setShowPrices(Boolean(checked))} />
                <Label htmlFor="show-prices-rep">{t('general.showPrices')}</Label>
            </div>
            <div className='flex gap-2'>
                <Button onClick={handleExportToExcel} variant="outline">
                    <FileDown className="mr-2 h-4 w-4" />
                    Exporter Excel
                </Button>
                <Button onClick={handlePrint} id="print-button-report">
                    <Printer className="mr-2 h-4 w-4" />
                    {t('deliveryNote.print')}
                </Button>
            </div>
        </div>
    </div>
  );
}
