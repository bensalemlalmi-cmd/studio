'use client';

import React from 'react';
import type { CancellationNote } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import * as xlsx from 'xlsx';

interface CancellationNotePreviewProps {
  note: CancellationNote;
}

export function CancellationNotePreview({ note }: CancellationNotePreviewProps) {
  const { t } = useLanguage();

  const getGenericItemName = (name: string) => name.split(' - ')[0];

  const safeDate = (note.date as any)?.toDate ? (note.date as any).toDate() : new Date(note.date);

  const handlePrint = () => {
    const printContent = document.getElementById('print-area-cancellation');
    if (!printContent) return;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (!printWindow) return;

    printWindow.document.write('<html><head><title>Bon d\'Annulation</title>');
    printWindow.document.write(`
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap');
        body { font-family: 'Roboto', sans-serif; margin: 20px; font-size: 12px; }
        .header { text-align: center; margin-bottom: 20px; }
        .header h1 { margin: 0; font-size: 24px; font-weight: bold; }
        .header p { margin: 0; font-size: 12px; }
        .info { display: flex; justify-content: space-between; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid black; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .footer { margin-top: 50px; text-align: right; }
        .reason { margin-top: 20px; padding: 10px; border: 1px solid #ccc; border-radius: 4px; }
        @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            #print-button-cancellation { display: none; }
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
    }, 500);
  };

  const handleExportToExcel = () => {
    const data = note.itemsReturned.map(item => ({
      "Désignation des Articles": `${getGenericItemName(item.inventoryItem.itemName)} - ${item.inventoryItem.category}`,
      "Quantité Retournée": `${item.quantity} ${item.inventoryItem.unit}`,
    }));

    const ws_data = [
      ["BON D'ANNULATION"],
      [],
      ["N°:", note.id],
      ["Annulation du Bon de Sortie N°:", note.originalNoteId],
      ["Bénéficiaire:", note.beneficiary],
      ["Motif de l'annulation:", note.reason],
      [],
      ["Désignation des Articles", "Quantité Retournée"],
      ...data.map(d => [d["Désignation des Articles"], d["Quantité Retournée"]])
    ];

    const ws = xlsx.utils.aoa_to_sheet(ws_data);
    ws['!cols'] = [ { wch: 50 }, { wch: 20 } ];
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, "Bon d'Annulation");
    xlsx.writeFile(wb, `Bon_Annulation_${note.id.replace(/\//g, '_')}.xlsx`);
  };

  return (
    <div className="p-6">
        <div id="print-area-cancellation" className="bg-white text-black text-sm p-8 rounded shadow-lg max-h-[70vh] overflow-y-auto">
            <div className="text-center mb-6">
                <p className="font-semibold text-xs">Ministère des Travaux Publics</p>
                <p className="font-semibold text-xs">D.T.P. - Wilaya de LAGHOUAT</p>
                <h1 className="text-2xl font-bold mt-4 mb-2">BON D'ANNULATION</h1>
                <p className="font-bold">N°: {note.id}</p>
            </div>

            <div className="flex justify-between mb-6">
                <div>
                    <p><span className="font-semibold">Annulation du Bon de Sortie N°:</span> {note.originalNoteId}</p>
                </div>
                <div>
                    <p><span className="font-semibold">Bénéficiaire:</span> {note.beneficiary}</p>
                </div>
            </div>

            <div className="reason">
                <p><span className="font-semibold">Motif de l'annulation:</span> {note.reason}</p>
            </div>

            <h2 className="font-bold mt-6 mb-2">Articles retournés au stock :</h2>
            <table className="w-full border-collapse border border-gray-400">
                <thead>
                <tr className="bg-gray-200">
                    <th className="border border-gray-300 p-2 font-bold">Désignation des Articles</th>
                    <th className="border border-gray-300 p-2 font-bold w-[120px] text-center">Quantité Retournée</th>
                </tr>
                </thead>
                <tbody>
                {note.itemsReturned.map((item, index) => (
                    <tr key={index}>
                        <td className="border border-gray-300 p-2">{getGenericItemName(item.inventoryItem.itemName)} - {item.inventoryItem.category}</td>
                        <td className="border border-gray-300 p-2 text-center">{item.quantity} {item.inventoryItem.unit}</td>
                    </tr>
                ))}
                </tbody>
            </table>

            <div className="footer">
                <p>Fait à Laghouat, le: {format(safeDate, 'dd/MM/yyyy')}</p>
            </div>

             <div className="flex justify-between mt-16">
                <div className="w-1/2 text-center">
                    <p className="font-semibold">Nom, Prénoms & Signature du responsable</p>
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
            <Button onClick={handlePrint} id="print-button-cancellation">
            <Printer className="mr-2 h-4 w-4" />
            {t('deliveryNote.print')}
            </Button>
        </div>
    </div>
  );
}
