'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Camera, VideoOff } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
  children: React.ReactNode;
}

export function BarcodeScanner({ onScan, children }: BarcodeScannerProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const getCameraStream = async (): Promise<MediaStream | null> => {
      try {
        // First, try for the environment camera (rear camera)
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        return stream;
      } catch (err) {
        // If environment camera fails, it's not a critical error, just try the next option.
        console.log("Could not get environment camera, falling back to default camera.");
        try {
            // Fallback to any camera
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            return stream;
        } catch (error) {
            // This error means no camera is available or permissions are denied.
            // This is a handled state, so we don't need to log it as a critical error.
            console.log("No camera device found or permission denied.");
            return null;
        }
      }
    };
    
    const setupCamera = async () => {
        if (!open) {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
            return;
        }

        const stream = await getCameraStream();

        if (stream) {
            setHasCameraPermission(true);
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } else {
            setHasCameraPermission(false);
            toast({
              variant: 'destructive',
              title: t('barcodeScanner.cameraErrorTitle'),
              description: t('barcodeScanner.cameraErrorDesc'),
            });
        }
    }

    setupCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [open, toast, t]);
  
  const handleSimulateScan = () => {
    const randomBarcode = `SIM-${Math.floor(100000 + Math.random() * 900000)}`;
    onScan(randomBarcode);
    toast({
        title: t('barcodeScanner.scanSuccessTitle'),
        description: `${t('barcodeScanner.scanSuccessDesc')} ${randomBarcode}`
    })
    setOpen(false);
  }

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
            {hasCameraPermission ? (
                 <video ref={videoRef} className="w-full aspect-video rounded-md" autoPlay muted playsInline />
            ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <VideoOff className="w-12 h-12"/>
                    <p>{t('barcodeScanner.noCamera')}</p>
                </div>
            )}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4/5 h-2/5 border-2 border-dashed border-destructive rounded-lg" />
        </div>
        {hasCameraPermission === false && (
            <Alert variant="destructive">
                <Camera className="h-4 w-4" />
                <AlertTitle>{t('barcodeScanner.permissionTitle')}</AlertTitle>
                <AlertDescription>{t('barcodeScanner.permissionDesc')}</AlertDescription>
            </Alert>
        )}
        <DialogFooter>
            <Alert variant="default" className="text-sm text-muted-foreground mr-auto">
                <AlertDescription>{t('barcodeScanner.notImplemented')}</AlertDescription>
            </Alert>
            <Button onClick={handleSimulateScan} disabled={hasCameraPermission === false}>{t('barcodeScanner.simulateButton')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
