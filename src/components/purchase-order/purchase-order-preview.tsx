'use client';

import React from 'react';
import type { PurchaseOrder } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { format } from 'date-fns';

interface PurchaseOrderPreviewProps {
  note: PurchaseOrder;
}

export function PurchaseOrderPreview({ note }: PurchaseOrderPreviewProps) {
  const { t } = useLanguage();
  const totalAmount = note.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

  const handlePrint = () => {
    const printContent = document.getElementById('print-area-po');
    if (!printContent) return;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (!printWindow) return;

    printWindow.document.write('<html><head><title>Bon de Commande</title>');
    printWindow.document.write(`
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap');
        body { font-family: 'Roboto', sans-serif; margin: 20px; font-size: 12px; }
        .header { text-align: center; margin-bottom: 20px; }
        .header h1 { margin: 0; font-size: 24px; font-weight: bold; }
        .info { display: flex; justify-content: space-between; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid black; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .total-row td { font-weight: bold; border-top: 2px solid black; }
        .footer { margin-top: 50px; text-align: right; }
        .signature { margin-top: 60px; padding-top: 5px; border-top: 1px dotted black; display: inline-block; }
        @media print {
            body { -webkit-print-color-adjust: exact; }
            #print-button-po { display: none; }
        }
      </style>
    `);
    printWindow.document.write('</head><body>');
    printWindow.document.write(printContent.innerHTML);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    
    // Create a new print task for the second copy
    const printWindow2 = window.open('', '', 'height=800,width=800');
    if (!printWindow2) {
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
        return;
    }
    
    printWindow2.document.write(printWindow.document.documentElement.outerHTML);
    printWindow2.document.close();

    // Print both windows
    setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        printWindow.close();

        setTimeout(() => {
            printWindow2.focus();
            printWindow2.print();
            printWindow2.close();
        }, 500);

    }, 250);
  };

  return (
    <div className="p-6">
        <div id="print-area-po" className="bg-white text-black text-sm p-8 rounded shadow-lg max-h-[70vh] overflow-y-auto">
            <div className="header">
                <h1>BON DE COMMANDE</h1>
            </div>

            <div className="info">
                <div>
                    <p><strong>Fournisseur:</strong></p>
                    <p>{note.supplierName}</p>
                </div>
                <div style={{textAlign: 'right'}}>
                    <p><strong>Bon de Commande N°:</strong> {note.id}</p>
                    <p><strong>Date:</strong> {format(note.date, 'dd/MM/yyyy')}</p>
                </div>
            </div>

            <table>
                <thead>
                <tr>
                    <th>Réf.</th>
                    <th>Désignation</th>
                    <th style={{textAlign: 'center'}}>Unité</th>
                    <th style={{textAlign: 'center'}}>Qté</th>
                    <th style={{textAlign: 'right'}}>Prix U. HT</th>
                    <th style={{textAlign: 'right'}}>Montant HT</th>
                </tr>
                </thead>
                <tbody>
                {note.items.map((item, index) => (
                    <tr key={index}>
                        <td>{item.reference}</td>
                        <td>{item.itemName} - {item.category}</td>
                        <td style={{textAlign: 'center'}}>{item.unit}</td>
                        <td style={{textAlign: 'center'}}>{item.quantity}</td>
                        <td style={{textAlign: 'right'}}>{item.unitPrice.toFixed(2)} DA</td>
                        <td style={{textAlign: 'right'}}>{(item.quantity * item.unitPrice).toFixed(2)} DA</td>
                    </tr>
                ))}
                {Array.from({ length: Math.max(0, 10 - note.items.length) }).map((_, index) => (
                    <tr key={`empty-${index}`}><td style={{height: '2rem'}}>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>
                ))}
                </tbody>
                <tfoot>
                    <tr className="total-row">
                        <td colSpan={5} style={{textAlign: 'right'}}>Total HT</td>
                        <td style={{textAlign: 'right'}}>{totalAmount.toFixed(2)} DA</td>
                    </tr>
                     <tr className="total-row">
                        <td colSpan={5} style={{textAlign: 'right'}}>TVA (19%)</td>
                        <td style={{textAlign: 'right'}}>{(totalAmount * 0.19).toFixed(2)} DA</td>
                    </tr>
                     <tr className="total-row">
                        <td colSpan={5} style={{textAlign: 'right'}}>Total TTC</td>
                        <td style={{textAlign: 'right'}}>{(totalAmount * 1.19).toFixed(2)} DA</td>
                    </tr>
                </tfoot>
            </table>

            <div className="footer">
                <p>Signature et Cachet</p>
                <div className="signature" />
            </div>
        </div>
        <div className="flex justify-end pt-6">
            <Button onClick={handlePrint} id="print-button-po">
            <Printer className="mr-2 h-4 w-4" />
            {t('deliveryNote.print')} (2 Copies)
            </Button>
        </div>
    </div>
  );
}
