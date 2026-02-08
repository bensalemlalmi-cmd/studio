'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { SetupForm } from '@/components/auth/setup-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Building, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';

function LoadingScreen() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
             <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    )
}

export default function SetupPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const firestore = useFirestore();
  const [isCheckingSetup, setIsCheckingSetup] = useState(true);

  const metadataRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'metadata', 'user_setup');
  }, [firestore]);

  const { data: setupDoc, isLoading: isMetadataLoading } = useDoc(metadataRef);
  
   useEffect(() => {
    if (!isMetadataLoading) {
      if (setupDoc !== null) {
        // Setup is already complete, redirect to login.
        router.push('/login');
      } else {
        // Setup is not complete, show the form.
        setIsCheckingSetup(false);
      }
    }
  }, [isMetadataLoading, setupDoc, router]);

  if (isCheckingSetup || isMetadataLoading) {
      return <LoadingScreen />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="rounded-full bg-primary p-3">
              <Building className="h-6 w-6 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">{t('login.setupTitle')}</CardTitle>
          <CardDescription>{t('login.setupDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <SetupForm />
        </CardContent>
        <CardFooter>
            <p className="w-full text-center text-xs text-muted-foreground">
                {t('general.developedBy')}
            </p>
        </CardFooter>
      </Card>
    </div>
  );
}
