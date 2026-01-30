'use client';

import React from 'react';
import type { Report } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { format } from 'date-fns';

interface ReportPreviewProps {
  report: Report;
}

export function ReportPreview({ report }: ReportPreviewProps) {
  const { t } = useLanguage();

  const handlePrint = () => {
    const printContent = document.getElementById('print-area-report');
    if (!printContent) return;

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
        <div className="flex justify-end pt-6">
            <Button onClick={handlePrint} id="print-button-report">
                <Printer className="mr-2 h-4 w-4" />
                {t('deliveryNote.print')}
            </Button>
        </div>
    </div>
  );
}
