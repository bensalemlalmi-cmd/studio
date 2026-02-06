'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Camera, VideoOff, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/browser';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
  children: React.ReactNode;
}

export function BarcodeScanner({ onScan, children }: BarcodeScannerProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);

  useEffect(() => {
    if (!open) {
      // Cleanup when dialog is closed
      if (readerRef.current) {
        readerRef.current.reset();
        readerRef.current = null;
      }
      setIsScanning(false);
      setHasPermission(null);
      return;
    }

    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;

    const startScan = async () => {
      try {
        // First, try for the environment camera (rear camera on phones)
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setHasPermission(true);

        if (videoRef.current) {
          setIsScanning(true);
          try {
            await reader.decodeFromStream(stream, videoRef.current, (result, error) => {
              if (result) {
                // Stop scanning and close dialog on success
                reader.reset();
                onScan(result.getText());
                toast({
                  title: t('barcodeScanner.scanSuccessTitle'),
                  description: `${t('barcodeScanner.scanSuccessDesc')} ${result.getText()}`
                });
                setOpen(false);
              }
              if (error && !(error instanceof NotFoundException)) {
                console.error("Barcode scan error:", error);
              }
            });
          } catch(decodeError) {
             console.error("Decode stream error:", decodeError);
             setIsScanning(false);
          }
        }
      } catch (err) {
        console.warn("Could not get environment camera, falling back to default.", err);
        try {
            // Fallback to any available camera
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            setHasPermission(true);
            if (videoRef.current) {
                setIsScanning(true);
                 await reader.decodeFromStream(stream, videoRef.current, (result, error) => {
                    if (result) {
                        reader.reset();
                        onScan(result.getText());
                        toast({
                        title: t('barcodeScanner.scanSuccessTitle'),
                        description: `${t('barcodeScanner.scanSuccessDesc')} ${result.getText()}`
                        });
                        setOpen(false);
                    }
                    if (error && !(error instanceof NotFoundException)) {
                        console.error("Barcode scan error:", error);
                    }
                });
            }
        } catch (finalErr) {
            console.error("Camera permission error:", finalErr);
            setHasPermission(false);
        }
      }
    };

    startScan();

    // Cleanup on unmount
    return () => {
      if (readerRef.current) {
        readerRef.current.reset();
        readerRef.current = null;
      }
    };
  }, [open, onScan, t, toast]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>{t('barcodeScanner.title')}</DialogTitle>
          <DialogDescription>{t('barcodeScanner.description')}</DialogDescription>
        </DialogHeader>
        <div className="p-4 rounded-lg bg-muted relative aspect-video flex items-center justify-center">
            <video ref={videoRef} className="w-full aspect-video rounded-md" hidden={!isScanning} />
            
            {isScanning && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4/5 h-2/5 border-2 border-dashed border-destructive rounded-lg" />
            )}

            {!isScanning && hasPermission === null && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Loader2 className="w-10 h-10 animate-spin"/>
                    <p>{t('barcodeScanner.initializing')}</p>
                </div>
            )}
            
            {hasPermission === false && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <VideoOff className="w-12 h-12"/>
                <p>{t('barcodeScanner.noCamera')}</p>
              </div>
            )}
        </div>
        
        {hasPermission === false && (
            <Alert variant="destructive">
                <Camera className="h-4 w-4" />
                <AlertTitle>{t('barcodeScanner.permissionTitle')}</AlertTitle>
                <AlertDescription>{t('barcodeScanner.permissionDesc')}</AlertDescription>
            </Alert>
        )}
        <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t('warehouse.cancel')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
