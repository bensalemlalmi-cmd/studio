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

  const handlePrint = () => {
    const printContentEl = document.getElementById('print-area-report');
    if (!printContentEl) return;

    // 1. Clone the content to modify it for printing without affecting the screen
    const contentClone = printContentEl.cloneNode(true) as HTMLElement;

    // 2. Modify the clone if prices should be hidden
    if (!showPrices) {
        const table = contentClone.querySelector('table');
        if (table) {
            // Remove price columns from header and body
            table.querySelectorAll('tr').forEach(row => {
                row.cells[3]?.remove(); // Remove Total Price column first
                row.cells[2]?.remove(); // Remove Unit Price column
            });
            // Remove total consumption value from the footer
            contentClone.querySelector('.total')?.remove();
        }
    }

    // 3. Aggregate all CSS rules from the main document
    let allCss = "";
    try {
        for (const sheet of Array.from(document.styleSheets)) {
            try {
                if (sheet.cssRules) {
                    for (const rule of Array.from(sheet.cssRules)) {
                        allCss += rule.cssText;
                    }
                }
            } catch (e) {
                console.warn("Could not read CSS rule for printing:", e);
            }
        }
    } catch (e) {
        console.error("Error collecting stylesheets for print:", e);
    }

    // 4. Add forceful overrides for black & white printing and page layout
    const printOverrides = `
      body, html {
        background: white !important;
        color: black !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      #print-area-report, #print-area-report * {
        color: black !important;
        background-color: white !important;
      }
      #print-area-report table, #print-area-report th, #print-area-report td {
        border: 1px solid black !important;
      }
      #print-area-report .bg-gray-200 { /* specific for table header */
        background-color: #f2f2f2 !important;
      }
      #print-area-report {
        box-shadow: none !important;
        border: none !important;
      }
      @page {
          size: A4 landscape;
          margin: 20px;
      }
    `;

    allCss += printOverrides;

    // 5. Get the HTML of the (potentially modified) clone
    const contentHTML = contentClone.innerHTML;

    // 6. Open a new window and print
    const printWindow = window.open('', '', 'height=800,width=1200');
    if (!printWindow) {
      alert("Veuillez autoriser les fenêtres pop-up pour l'impression.");
      return;
    }

    printWindow.document.write(\`
      <html>
        <head>
          <title>Rapport de Consommation</title>
          <style type="text/css">
            \${allCss}
          </style>
        </head>
        <body>
          \${contentHTML}
        </body>
      </html>
    \`);

    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }, 750);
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
      row[t('deliveryNote.designation')] = item.itemName;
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
    if (showPrices && report.items.length > 0) {
         xlsx.utils.sheet_add_aoa(ws, [["Total Consommation (DA):", report.totalConsumptionValue.toFixed(2)]], { origin: -1 });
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
                        <td>{item.itemName}</td>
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
