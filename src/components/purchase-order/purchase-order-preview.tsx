'use client';

import React, { useState } from 'react';
import type { PurchaseOrder } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import * as xlsx from 'xlsx';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';

interface PurchaseOrderPreviewProps {
  note: PurchaseOrder;
}

export function PurchaseOrderPreview({ note }: PurchaseOrderPreviewProps) {
  const { t } = useLanguage();
  const [showPrices, setShowPrices] = useState(true);
  const items = note.items || [];

  const getGenericItemName = (name: string) => name.split(' - ')[0];

  const handlePrint = () => {
    const printContentEl = document.getElementById('print-area-po');
    if (!printContentEl) return;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (!printWindow) return;

    printWindow.document.write('<html><head><title>Bon de Commande</title>');
    printWindow.document.write(`
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Times+New+Roman,serif&display=swap');
        body { 
            font-family: 'Times New Roman', Times, serif; 
            margin: 40px; 
            font-size: 14px; 
            direction: ltr;
        }
        .header-container {
            text-align: center;
            line-height: 1.4;
        }
        .recipient {
            margin-top: 20px;
            margin-bottom: 20px;
        }
        .title-section {
            text-align: center;
            font-weight: bold;
            font-size: 18px;
            text-decoration: underline;
            margin-top: 30px;
            margin-bottom: 20px;
        }
        .title-section span {
             font-weight: normal;
        }
        table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px; 
            font-size: 14px;
            border: 1px solid black;
        }
        th, td { 
            border: 1px solid black; 
            padding: 8px; 
            text-align: left; 
        }
        th { 
            background-color: #f2f2f2; 
            font-weight: bold;
            text-align: center;
        }
        td.center { text-align: center; }
        td.right { text-align: right; }
        .total-section {
            display: flex;
            justify-content: flex-end;
            margin-top: 20px;
            font-weight: bold;
        }
        .footer { 
            margin-top: 50px;
            display: flex;
            justify-content: flex-end;
        }
        .footer-content {
            text-align: center;
        }
        .signature { 
            margin-top: 60px;
        }
        @media print {
            body { -webkit-print-color-adjust: exact; }
            #print-button-po, .print-options { display: none !important; }
        }
      </style>
    `);

    const contentClone = printContentEl.cloneNode(true) as HTMLElement;
    const table = contentClone.querySelector('table');
    if (table && !showPrices) {
        // unitPrice is 4th col (idx 3), total is 5th (idx 4)
        const priceIndices = [3, 4];
        table.querySelectorAll('tr').forEach(row => {
            priceIndices.sort((a,b) => b-a).forEach(index => { // remove from end to not mess up indices
                row.cells[index]?.remove();
            });
        });
        contentClone.querySelector('.total-section')?.remove();
    }
    
    printWindow.document.write('</head><body>');
    printWindow.document.write(contentClone.innerHTML);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    
    const printWindow2 = window.open('', '', 'height=800,width=800');
    if (!printWindow2) {
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
        return;
    }
    
    printWindow2.document.write(printWindow.document.documentElement.outerHTML);
    printWindow2.document.close();

    setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        printWindow.close();

        setTimeout(() => {
            printWindow2.focus();
            printWindow2.print();
            printWindow2.close();
        }, 500);

    }, 500);
  };

  const handleExportToExcel = () => {
    let headers: string[];
    let data;

    if (showPrices) {
        headers = ["N°", "Désignation des matériels", "Unité", "Quantité", "Prix Unitaire (DA)", "Prix Total (DA)"];
        data = items.map((item, index) => ({
            "N°": (index + 1).toString().padStart(2, '0'),
            "Désignation": `${getGenericItemName(item.itemName)} - ${item.category}`,
            "Unité": item.unit,
            "Quantité": item.quantity,
            "Prix Unitaire": (item.unitPrice || 0).toFixed(2),
            "Prix Total": (item.quantity * (item.unitPrice || 0)).toFixed(2)
        }));
    } else {
        headers = ["N°", "Désignation des matériels", "Unité", "Quantité"];
        data = items.map((item, index) => ({
            "N°": (index + 1).toString().padStart(2, '0'),
            "Désignation": `${getGenericItemName(item.itemName)} - ${item.category}`,
            "Unité": item.unit,
            "Quantité": item.quantity
        }));
    }

    const ws = xlsx.utils.json_to_sheet(data, { header: headers });
    
    ws['!cols'] = showPrices 
        ? [{ wch: 5 }, { wch: 50 }, { wch: 10 }, { wch: 10 }, { wch: 15 }, { wch: 15 }]
        : [{ wch: 5 }, { wch: 50 }, { wch: 10 }, { wch: 10 }];

    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, "Bon de Commande");
    xlsx.writeFile(wb, `Bon_de_Commande_${note.id.replace(/\//g, '_')}.xlsx`);
  };

  const totalValue = items.reduce((sum, item) => sum + (item.quantity * (item.unitPrice || 0)), 0);

  return (
    <div className="p-6">
        <div id="print-area-po" className="bg-white text-black text-sm p-8 rounded shadow-lg max-h-[70vh] overflow-y-auto">
            <div className="header-container">
                <p>REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE</p>
                <p>MINISTERE DES TRAVAUX PUBLICS</p>
                <p>DIRECTION DES TRAVAUX PUBLICS</p>
                <p>DE LA WILAYA DE LAGHOUAT</p>
                <p>SUBDIVISION PARC A MATERIEL</p>
                <p>N°: __________ /S.F.P.M/D.T.P/{format(note.date, 'yy')}</p>
                <div className="recipient">
                    <p>LE SUBDIVISIONNAIRE</p>
                    <p>A</p>
                    <p>MONSIEUR: LE DIRECTEUR DES TRAVAUX PUBLICS</p>
                    <p>DE LA WILAYA DE LAGHOUAT</p>
                </div>
            </div>

            <div className="title-section">
                <p>BON DE COMMANDE N: <span>{note.id}</span></p>
            </div>

            <table className="w-full border-collapse border border-black">
                <thead>
                <tr>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '50px'}}>N°</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200">Désignation des matériels</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '80px'}}>Unité</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '100px'}}>Quantité</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '120px'}}>P.U (DA)</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '120px'}}>Total (DA)</th>
                </tr>
                </thead>
                <tbody>
                {items.map((item, index) => (
                    <tr key={index}>
                        <td className="border border-black p-2 center">{(index + 1).toString().padStart(2, '0')}</td>
                        <td className="border border-black p-2">{getGenericItemName(item.itemName)} - {item.category}</td>
                        <td className="border border-black p-2 center">{item.unit}</td>
                        <td className="border border-black p-2 center">{item.quantity}</td>
                        <td className="border border-black p-2 right">{(item.unitPrice || 0).toFixed(2)}</td>
                        <td className="border border-black p-2 right">{(item.quantity * (item.unitPrice || 0)).toFixed(2)}</td>
                    </tr>
                ))}
                </tbody>
            </table>

            <div className="total-section">
                <span>Total Général: {totalValue.toFixed(2)} DA</span>
            </div>

            <div className="footer">
                <div className="footer-content">
                    <p>LAGHOUAT : {format(note.date, 'dd/MM/yyyy')}</p>
                    <div className="signature">
                        <p>LE SUBDIVISIONNAIRE</p>
                    </div>
                </div>
            </div>
        </div>
        <div className="flex justify-between items-center pt-6 gap-2 print-options">
            <div className="flex items-center space-x-2">
                <Checkbox id="show-prices-po" checked={showPrices} onCheckedChange={(checked) => setShowPrices(Boolean(checked))} />
                <Label htmlFor="show-prices-po">{t('general.showPrices')}</Label>
            </div>
            <div className="flex gap-2">
                <Button onClick={handleExportToExcel} variant="outline">
                    <FileDown className="mr-2 h-4 w-4" />
                    Exporter Excel
                </Button>
                <Button onClick={handlePrint} id="print-button-po">
                    <Printer className="mr-2 h-4 w-4" />
                    {t('deliveryNote.print')} (2 Copies)
                </Button>
            </div>
        </div>
    </div>
  );
}
