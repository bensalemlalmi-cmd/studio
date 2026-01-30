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

  const handlePrint = () => {
    const printContent = document.getElementById('print-area-po');
    if (!printContent) return;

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
        .header, .sub-header, .recipient, .title-section {
            text-align: center;
        }
        .header {
            font-weight: bold;
            font-size: 16px;
        }
        .sub-header {
            font-size: 14px;
            line-height: 1.2;
        }
        .header-ref {
            text-align: left;
            margin-top: 20px;
        }
        .recipient {
            margin-top: 30px;
            margin-bottom: 30px;
        }
        .recipient p {
            margin: 2px 0;
        }
        .title-section {
            font-weight: bold;
            font-size: 18px;
            text-decoration: underline;
            margin-bottom: 5px;
        }
        .title-section span {
             font-weight: normal;
        }
        table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 20px; 
            font-size: 14px;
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
        .footer { 
            margin-top: 15px;
            display: flex;
            justify-content: flex-end;
        }
        .footer-right {
            text-align: center;
        }
        .signature { 
            margin-top: 50px;
        }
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
                <p>REPUBLIQUE ALGERIENNE DEMOCRATIQUE ET POPULAIRE</p>
            </div>
            <div className="sub-header">
                <p>MINISTERE DES TRAVAUX PUBLICS</p>
                <p>DIRECTION DES TRAVAUX PUBLICS</p>
                <p>DE LA WILAYA DE LAGHOUAT</p>
                <p>SUBDIVISION PARC A MATERIEL</p>
            </div>
            <div className="header-ref">
                <p>N°: __________ /S.T.P/D.K.E.H/{format(note.date, 'yyyy')}</p>
            </div>

            <div className="recipient">
                <p>LE SUBDIVISIONNAIRE</p>
                <p>A</p>
                <p>MONSIEUR: LE DIRECTEUR DES TRAVAUX PUBLICS</p>
                <p>DE LA WILAYA DE LAGHOUAT</p>
            </div>

            <div className="title-section">
                <p>BON DE COMMANDE N: <span>{note.id}</span></p>
            </div>

            <table className="w-full border-collapse">
                <thead>
                <tr>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200">Désignation des matériels</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '80px'}}>Unité</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '100px'}}>Quantité</th>
                    <th className="border border-black p-2 font-bold text-center bg-gray-200" style={{width: '200px'}}>Immatriculation du véhicule</th>
                </tr>
                </thead>
                <tbody>
                {note.items.map((item, index) => (
                    <tr key={index}>
                        <td className="border border-black p-2">{item.itemName} - {item.category}</td>
                        <td className="border border-black p-2" style={{textAlign: 'center'}}>{item.unit}</td>
                        <td className="border border-black p-2" style={{textAlign: 'center'}}>{item.quantity}</td>
                        <td className="border border-black p-2">{item.vehicleRegistration}</td>
                    </tr>
                ))}
                {Array.from({ length: Math.max(0, 15 - note.items.length) }).map((_, index) => (
                    <tr key={`empty-${index}`}>
                        <td className="border border-black p-2" style={{height: '2rem'}}>&nbsp;</td>
                        <td className="border border-black p-2"></td>
                        <td className="border border-black p-2"></td>
                        <td className="border border-black p-2"></td>
                    </tr>
                ))}
                </tbody>
            </table>

            <div className="footer">
                <div className="footer-right">
                    <p>LAGHOUAT : {format(note.date, 'yyyy/MM/dd')}</p>
                    <p className="signature">LE SUBDIVISIONNAIRE</p>
                </div>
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
