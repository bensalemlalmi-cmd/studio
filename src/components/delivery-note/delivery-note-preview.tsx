'use client';

import React from 'react';
import type { DeliveryNote } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import * as xlsx from 'xlsx';

interface DeliveryNotePreviewProps {
  note: DeliveryNote;
}

export function DeliveryNotePreview({ note }: DeliveryNotePreviewProps) {
  const { t } = useLanguage();
  const items = note.items || [];
  const totalRows = 12; // Define a total number of rows for the table
  const emptyRowsCount = Math.max(0, totalRows - items.length);
  const rowHeight = 38; // Corresponds to the `height: 38px` in CSS

  const getGenericItemName = (name: string) => name.split(' - ')[0];

  const handlePrint = () => {
    const printContent = document.getElementById('print-area');
    if (!printContent) return;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (!printWindow) return;

    printWindow.document.write('<html><head><title>Bon de Sortie</title>');
    printWindow.document.write(`
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap');
        body { font-family: 'Roboto', sans-serif; margin: 20px; font-size: 12px; }
        .header { text-align: center; margin-bottom: 20px; }
        .header h1 { margin: 0; font-size: 24px; font-weight: bold; }
        .header p { margin: 0; font-size: 12px; }
        .info { display: flex; justify-content: space-between; margin-bottom: 20px; }
        .info-left, .info-right { width: 48%; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid black; padding: 8px; text-align: left; height: ${rowHeight}px; }
        th { background-color: #f2f2f2; }
        .footer { margin-top: 50px; display: flex; justify-content: space-between; }
        .signature { text-align: center; width: 45%; }
        .signature p { margin-top: 40px; border-top: 1px dotted black; padding-top: 5px; }
        @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            #print-button { display: none; }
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
      }, 500); // Increased timeout
      return;
    }
    
    printWindow2.document.write('<html><head><title>Bon de Sortie - Copie</title>');
    printWindow2.document.write(printWindow.document.head.innerHTML);
    printWindow2.document.write('</head><body>');
    printWindow2.document.write(printContent.innerHTML);
    printWindow2.document.write('</body></html>');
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
        }, 500); // Delay to allow the first print dialog to open

    }, 500); // Increased timeout
  };

  const handleExportToExcel = () => {
    const data = items.map(item => ({
      "Désignation des Articles": `${getGenericItemName(item.inventoryItem.itemName)} - ${item.inventoryItem.category}`,
      "Quantité": `${item.quantity} ${item.inventoryItem.unit}`,
      "Immatriculation du véhicule": item.vehicleRegistration,
    }));

    const ws_data = [
      ["Ministère des Travaux Publics"],
      ["D.T.P. - Wilaya de LAGHOUAT"],
      [],
      ["BON DE SORTIE"],
      [],
      ["N°:", note.id, "", "Bénéficiaire:", note.beneficiary],
      [],
      ["Désignation des Articles", "Quantité", "Immatriculation du véhicule"],
      ...data.map(d => [d["Désignation des Articles"], d["Quantité"], d["Immatriculation du véhicule"]])
    ];

    const ws = xlsx.utils.aoa_to_sheet(ws_data);

    ws['!cols'] = [ { wch: 50 }, { wch: 20 }, { wch: 30 } ];

    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, "Bon de Sortie");
    xlsx.writeFile(wb, `Bon_de_Sortie_${note.id.replace(/\//g, '_')}.xlsx`);
  };

  return (
    <div className="p-6">
        <div id="print-area" className="bg-white text-black text-sm p-8 rounded shadow-lg max-h-[70vh] overflow-y-auto">
            <div className="text-center mb-6">
                <p className="font-semibold text-xs">Ministère des Travaux Publics</p>
                <p className="font-semibold text-xs">D.T.P. - Wilaya de LAGHOUAT</p>
                <h1 className="text-2xl font-bold mt-4 mb-2">BON DE SORTIE</h1>
                <p className="font-bold">N°: {note.id}</p>
            </div>

            <div className="flex justify-between mb-6">
                <div>
                <p>N°: __________ /DTP / W.L.</p>
                </div>
                <div>
                <p><span className="font-semibold">Bénéficiaire:</span> {note.beneficiary}</p>
                </div>
            </div>

            <table className="w-full border-collapse border border-gray-400">
                <thead>
                <tr className="bg-gray-200">
                    <th className="border border-gray-300 p-2 font-bold">Désignation des Articles</th>
                    <th className="border border-gray-300 p-2 font-bold w-[120px] text-center">Quantité</th>
                    <th className="border border-gray-300 p-2 font-bold w-[200px]">Immatriculation du véhicule</th>
                </tr>
                </thead>
                <tbody>
                {items.map((item, index) => (
                    <tr key={index}>
                    <td className="border border-gray-300 p-2">{getGenericItemName(item.inventoryItem.itemName)} - {item.inventoryItem.category}</td>
                    <td className="border border-gray-300 p-2 text-center">{item.quantity} {item.inventoryItem.unit}</td>
                    <td className="border border-gray-300 p-2">{item.vehicleRegistration}</td>
                    </tr>
                ))}
                {emptyRowsCount > 0 && (
                    <tr>
                         <td colSpan={3} className="p-0 border-gray-300" style={{ borderTopWidth: items.length > 0 ? '1px' : '0', borderBottomWidth: '1px', borderLeftWidth: '1px', borderRightWidth: '1px' }}>
                            <div className="relative" style={{ height: `${emptyRowsCount * rowHeight}px` }}>
                                 {/* This div is for the Z line */}
                                <div 
                                    className="absolute top-0 left-0 w-full h-full"
                                    style={{
                                        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25'%3e%3cline x1='0' y1='0' x2='100%25' y2='100%25' stroke='black' stroke-width='1.5'/%3e%3c/svg%3e")`,
                                        backgroundRepeat: 'no-repeat',
                                    }}
                                />
                                {/* These divs are to simulate the row lines */}
                                {Array.from({ length: emptyRowsCount - 1 }).map((_, index) => (
                                    <div key={index} className="h-[38px] border-b border-gray-300"></div>
                                ))}
                            </div>
                        </td>
                    </tr>
                )}
                </tbody>
            </table>

            <div className="flex justify-between items-end mt-8">
                <div className="text-xs">
                    <p className="font-bold">N.B.:</p>
                    <ul className="list-disc list-inside">
                        <li>Le Bon de Sortie est établi en trois (03) exp.</li>
                        <li>La souche est conservée au magasin.</li>
                        <li>Un exemplaire accompagne l'état journalier de la comptabilité matière.</li>
                        <li>Un exemplaire est destiné au Bénéficiaire.</li>
                        <li>Le Bon de Sortie est tiré d'un carnet numéroté. et paraphé par le responsable des moyen</li>
                    </ul>
                </div>
                <div className="text-right">
                    <p>Laghouat, le: {format(note.date, 'dd/MM/yyyy')}</p>
                </div>
            </div>

            <div className="flex justify-between mt-16">
                <div className="w-1/2 text-center">
                    <p className="font-semibold">Nom, Prénoms & Signature du Bénéficiaire</p>
                    <div className="mt-16 border-t-2 border-dotted border-gray-400"/>
                </div>
                <div className="w-1/2 text-center">
                    <p className="font-semibold">Signature de l'agent magasinier</p>
                    <div className="mt-16 border-t-2 border-dotted border-gray-400"/>
                </div>
            </div>
        </div>
        <div className="flex justify-end pt-6 gap-2">
            <Button onClick={handleExportToExcel} variant="outline">
                <FileDown className="mr-2 h-4 w-4" />
                Exporter Excel
            </Button>
            <Button onClick={handlePrint} id="print-button">
            <Printer className="mr-2 h-4 w-4" />
            {t('deliveryNote.print')} (2 Copies)
            </Button>
        </div>
    </div>
  );
}
