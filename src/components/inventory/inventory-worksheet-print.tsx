'use client';

import React from 'react';
import type { CountedItemForReport } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { format } from 'date-fns';

export function InventoryWorksheetPrint({ items, warehouseName }: { items: CountedItemForReport[], warehouseName: string }) {
    const { t } = useLanguage();

    const handlePrint = () => {
        const printContent = document.getElementById('print-area-inventory-worksheet');
        if (!printContent) return;

        const printWindow = window.open('', '', 'height=800,width=800');
        if (!printWindow) return;
        
        printWindow.document.write('<html><head><title>Fiche d\'inventaire</title>');
        printWindow.document.write(`
          <style>
            body { font-family: 'Times New Roman', Times, serif; margin: 20px; font-size: 12px; }
            @page { size: A4; margin: 20mm; }
            .header { text-align: center; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 20px; font-weight: bold; }
            .header p { margin: 2px 0; }
            table { width: 100%; border-collapse: collapse; page-break-inside: auto; }
            tr { page-break-inside: avoid; page-break-after: auto; }
            thead { display: table-header-group; }
            th, td { border: 1px solid black; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; text-align: center; }
            td.center { text-align: center; }
            td.empty-box { height: 25px; }
            .footer { margin-top: 40px; display: flex; justify-content: space-between; page-break-before: always; }
            @media print {
                body { -webkit-print-color-adjust: exact; }
                #print-button-inventory-worksheet { display: none; }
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

    return (
        <>
            <div id="print-area-inventory-worksheet" className="absolute -left-[9999px] top-0">
                <div className="header">
                    <h1>Fiche d'Inventaire</h1>
                    <p>Magasin: {warehouseName}</p>
                    <p>Date: {format(new Date(), 'dd/MM/yyyy')}</p>
                </div>

                <table className="w-full border-collapse border border-gray-400">
                    <thead>
                        <tr className="bg-gray-200">
                            <th>Désignation</th>
                            <th>Catégorie</th>
                            <th>Unité</th>
                            <th>Qté Système</th>
                            <th>Qté Comptée</th>
                            <th>Notes</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item) => (
                            <tr key={item.id}>
                                <td>{item.name}</td>
                                <td className="center">{item.category}</td>
                                <td className="center">{item.unit}</td>
                                <td className="center">{item.systemQty}</td>
                                <td className="empty-box"></td>
                                <td className="empty-box"></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 <div className="footer">
                    <div>
                        <p>Nom et Signature du Magasinier:</p>
                        <div style={{height: '60px'}}></div>
                    </div>
                    <div>
                        <p>Nom et Signature du Contrôleur:</p>
                         <div style={{height: '60px'}}></div>
                    </div>
                </div>
            </div>
            <Button onClick={handlePrint} id="print-button-inventory-worksheet" variant="outline">
                <Printer className="mr-2 h-4 w-4" />
                {t('inventoryCount.printWorksheet')}
            </Button>
        </>
    );
}
