'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogTrigger
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import type { InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';

interface PrintableBarcodeDialogProps {
  item: InventoryItem;
  children: React.ReactNode;
}

const BarcodeSVG = ({ barcode }: { barcode: string }) => {
    // This is a very simple visual representation, not a real standard.
    // It creates pseudo-random bars for visual effect.
    if (!barcode) return null;
    const bars = barcode.split('').map((char) => {
        const charCode = char.charCodeAt(0) % 3; // 0, 1, 2
        const width = (charCode + 1) * 2; // 2, 4, 6
        return { width };
    });

    let x = 0;
    return (
        <svg height="80" className="w-full max-w-sm">
            {bars.map((bar, index) => {
                const barX = x;
                x += bar.width + 2; // bar width + space
                return (
                    <rect key={index} x={barX} y="0" width={bar.width} height="80" fill="black" />
                )
            })}
        </svg>
    )
}

export function PrintableBarcodeDialog({ item, children }: PrintableBarcodeDialogProps) {
  const { t } = useLanguage();
  const [open, setOpen] = React.useState(false);

  const handlePrint = () => {
    const printContents = document.getElementById('printable-barcode-area')?.innerHTML;
    
    if (printContents) {
      const printWindow = window.open('', '_blank');
      printWindow?.document.write(`
        <html>
          <head>
            <title>${t('barcodePrinter.title')}</title>
            <style>
              @media print {
                body {
                  margin: 0;
                  padding: 20px;
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  justify-content: center;
                  text-align: center;
                }
                h3 { font-family: sans-serif; font-size: 16px; margin: 0 0 4px 0; }
                .category-text { font-family: sans-serif; font-size: 12px; color: #555; margin: 0 0 10px 0; }
                .barcode-text { font-family: monospace; font-size: 14px; letter-spacing: 2px; margin: 5px 0 0 0; color: #000; }
                svg { max-width: 300px; height: 60px; }
              }
            </style>
          </head>
          <body>
            ${printContents}
          </body>
        </html>
      `);
      printWindow?.document.close();
      printWindow?.focus();
      printWindow?.print();
      printWindow?.close();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('barcodePrinter.title')}</DialogTitle>
          <DialogDescription>{t('barcodePrinter.description')}</DialogDescription>
        </DialogHeader>
        <div id="printable-barcode-area" className="py-6 flex flex-col items-center justify-center gap-2 text-center">
            <h3 className="text-lg font-semibold">{item.item_name}</h3>
            <p className="text-sm text-muted-foreground category-text">{item.category}</p>
            <div className="w-full px-4">
              <BarcodeSVG barcode={item.barcode} />
            </div>
            <p className="font-mono tracking-widest text-xl barcode-text">{item.barcode}</p>
        </div>
        <DialogFooter>
          <Button onClick={handlePrint} className="w-full">
            <Printer className="mr-2 h-4 w-4" />
            {t('barcodePrinter.printButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
