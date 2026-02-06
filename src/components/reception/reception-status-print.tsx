'use client';

import React from 'react';
import type { SupplierInvoice } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { format } from 'date-fns';
import { DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface ReceptionStatusPrintProps {
  invoice: SupplierInvoice;
}

export function ReceptionStatusPrint({ invoice }: ReceptionStatusPrintProps) {
  const { t } = useLanguage();

  const handlePrint = () => {
    const printContent = document.getElementById('print-area-reception-status');
    if (!printContent) return;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (!printWindow) return;
    
    printWindow.document.write('<html><head><title>État de Réception</title>');
    printWindow.document.write(`
      <style>
        body { font-family: 'Times New Roman', Times, serif; margin: 20px; font-size: 12px; }
        .header { text-align: center; margin-bottom: 20px; }
        .header h1 { margin: 0; font-size: 20px; font-weight: bold; }
        .header p { margin: 2px 0; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid black; padding: 5px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; text-align: center; }
        td.center { text-align: center; }
        td.right { text-align: right; }
        .footer { text-align: right; margin-top: 20px; }
        @media print {
            body { -webkit-print-color-adjust: exact; }
            .print-hide { display: none; }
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

  const safeDate = (invoice.invoiceDate as any)?.toDate ? (invoice.invoiceDate as any).toDate() : new Date(invoice.invoiceDate);

  return (
    <>
      <DialogHeader className="p-6 pb-0">
          <DialogTitle>{t('reception.receptionStatusReport')}</DialogTitle>
      </DialogHeader>
      <div className="p-6">
          <div id="print-area-reception-status" className="bg-white text-black text-sm p-8 rounded shadow-lg max-h-[70vh] overflow-y-auto">
              <div className="header">
                  <h1>État de Réception - Facture Fournisseur</h1>
                  <p><strong>Fournisseur:</strong> {invoice.supplierName}</p>
                  <p><strong>N° Facture:</strong> {invoice.invoiceNumber}</p>
                  <p><strong>Date Facture:</strong> {format(safeDate, 'dd/MM/yyyy')}</p>
              </div>

              <table className="w-full border-collapse border border-gray-400">
                  <thead>
                  <tr className="bg-gray-200">
                      <th>{t('purchaseOrder.designation')}</th>
                      <th className="center">{t('reception.ordered')}</th>
                      <th className="center">{t('reception.received')}</th>
                      <th className="center">{t('reception.remaining')}</th>
                  </tr>
                  </thead>
                  <tbody>
                  {invoice.items.map((item) => {
                      const totalReceived = item.receptionHistory?.reduce((sum, rec) => sum + rec.quantity, 0) || 0;
                      const remaining = item.quantity - totalReceived;
                      return (
                          <tr key={item.id}>
                              <td>{item.itemName} ({item.category} / {item.reference})</td>
                              <td className="center">{item.quantity} {item.unit}</td>
                              <td className="center">{totalReceived} {item.unit}</td>
                              <td className="center font-bold">{remaining} {item.unit}</td>
                          </tr>
                      )
                  })}
                  </tbody>
              </table>

              <div className="footer">
                  <p>Imprimé le: {format(new Date(), 'dd/MM/yyyy')}</p>
              </div>
          </div>
          <div className="flex justify-end pt-6 print-hide">
              <Button onClick={handlePrint}>
                  <Printer className="mr-2 h-4 w-4" />
                  {t('deliveryNote.print')}
              </Button>
          </div>
      </div>
    </>
  );
}
