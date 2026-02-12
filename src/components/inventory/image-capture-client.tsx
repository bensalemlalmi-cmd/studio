'use client';
import { useState, useRef } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Loader2, Camera, CheckCircle, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

export function ImageCaptureClient({ sessionId }: { sessionId: string }) {
    const { t } = useLanguage();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
    const [error, setError] = useState('');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setImagePreview(result);
                setError('');
                setStatus('idle');
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleUpload = async () => {
        if (!firestore || !user || !imagePreview) return;
        
        setStatus('uploading');
        setError('');

        try {
            const sessionRef = doc(firestore, 'image-capture-sessions', sessionId);
            await updateDoc(sessionRef, {
                imageDataUri: imagePreview,
                status: 'completed',
            });
            setStatus('success');
            toast({ title: t('phoneCapture.uploadSuccessTitle'), description: t('phoneCapture.uploadSuccessDesc') });

        } catch (e: any) {
            let errorMessage = e.message || 'An unknown error occurred.';
            if (e.code === 'permission-denied') {
                errorMessage = t('phoneCapture.permissionDeniedError');
            }
            setStatus('error');
            setError(errorMessage);
            toast({ variant: 'destructive', title: t('phoneCapture.uploadFailedTitle'), description: errorMessage });
        }
    };

    if (isUserLoading) {
        return (
             <div className="flex h-screen w-full flex-col items-center justify-center bg-muted p-4 gap-4">
                <Loader2 className="h-8 w-8 animate-spin" />
                <p>{t('login.signingInButton')}</p>
            </div>
        )
    }

    if (!user) {
        return (
             <div className="flex h-screen w-full flex-col items-center justify-center bg-muted p-4 gap-4 text-center">
                <AlertTriangle className="h-8 w-8 text-destructive" />
                <h1 className="text-xl font-bold">{t('phoneCapture.loginRequiredTitle')}</h1>
                <p className="text-muted-foreground">{t('phoneCapture.loginRequiredDesc')}</p>
            </div>
        )
    }
    
    if (status === 'success') {
        return (
            <div className="flex h-screen w-full flex-col items-center justify-center bg-muted p-4 gap-4 text-center">
                <CheckCircle className="h-16 w-16 text-green-500" />
                <h1 className="text-2xl font-bold">{t('phoneCapture.uploadSuccessTitle')}</h1>
                <p className="text-muted-foreground">{t('phoneCapture.uploadSuccessDesc')}</p>
            </div>
        )
    }

    return (
        <div className="flex h-screen w-full flex-col items-center justify-center bg-background p-4 gap-6">
            <h1 className="text-2xl font-bold text-center">{t('phoneCapture.captureTitle')}</h1>
            
            <div className="w-full max-w-sm aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden relative">
                {imagePreview ? (
                    <Image src={imagePreview} alt="Image preview" fill objectFit="cover" />
                ) : (
                    <Camera className="h-16 w-16 text-muted-foreground" />
                )}
            </div>
            
             <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
            />
            
            {status === 'error' && (
                <Alert variant="destructive" className="w-full max-w-sm">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>{t('phoneCapture.uploadFailedTitle')}</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <div className="w-full max-w-sm space-y-2">
                 <Button className="w-full" size="lg" onClick={() => fileInputRef.current?.click()}>
                    <Camera className="mr-2 h-5 w-5" />
                    {imagePreview ? t('phoneCapture.retakeButton') : t('phoneCapture.selectButton')}
                </Button>
                
                <Button className="w-full" size="lg" onClick={handleUpload} disabled={!imagePreview || status === 'uploading'}>
                    {status === 'uploading' ? (
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    ) : (
                        <CheckCircle className="mr-2 h-5 w-5" />
                    )}
                    {status === 'uploading' ? t('phoneCapture.sendingButton') : t('phoneCapture.sendButton')}
                </Button>
            </div>
        </div>
    );
}
