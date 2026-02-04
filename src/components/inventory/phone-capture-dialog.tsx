'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import QRCode from "react-qr-code";
import { useDoc, useFirestore, useUser, deleteDocumentNonBlocking, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useLanguage } from '@/context/language-provider';

interface PhoneCaptureDialogProps {
  sessionId: string | null;
  onSessionComplete: (imageDataUri: string) => void;
  onOpenChange: (open: boolean) => void;
}

export function PhoneCaptureDialog({ sessionId, onSessionComplete, onOpenChange }: PhoneCaptureDialogProps) {
  const { t } = useLanguage();
  const firestore = useFirestore();
  
  // Guard against window being undefined during server-side rendering
  const [captureUrl, setCaptureUrl] = useState('');
  useEffect(() => {
    if (typeof window !== 'undefined' && sessionId) {
      setCaptureUrl(`${window.location.origin}/capture-image?session=${sessionId}`);
    }
  }, [sessionId]);

  const sessionRef = useMemoFirebase(() => {
    if (!firestore || !sessionId) return null;
    return doc(firestore, 'image-capture-sessions', sessionId);
  }, [firestore, sessionId]);

  const { data: sessionData, isLoading } = useDoc<{ status: string, imageDataUri?: string }>(sessionRef);

  useEffect(() => {
    if (sessionData?.status === 'completed' && sessionData.imageDataUri) {
      onSessionComplete(sessionData.imageDataUri);
      if (sessionRef) {
        deleteDocumentNonBlocking(sessionRef);
      }
      onOpenChange(false);
    }
  }, [sessionData, onSessionComplete, onOpenChange, sessionRef]);

  return (
    <Dialog open={!!sessionId} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('phoneCapture.title')}</DialogTitle>
          <DialogDescription>{t('phoneCapture.description')}</DialogDescription>
        </DialogHeader>
        <div className="py-6 flex flex-col items-center justify-center gap-6">
          {isLoading || !captureUrl ? (
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          ) : (
            <div className="p-4 bg-white rounded-lg">
              <QRCode value={captureUrl} size={256} />
            </div>
          )}
          <p className="text-sm text-muted-foreground text-center">{t('phoneCapture.waiting')}</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t('warehouse.cancel')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
