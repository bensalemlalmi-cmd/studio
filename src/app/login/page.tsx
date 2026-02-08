'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { LoginForm } from '@/components/auth/login-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Building, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { LanguageSwitcher } from '@/components/language-switcher';

function LoadingScreen() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
             <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    )
}

export default function LoginPage() {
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
    // We only perform the check once metadata is loaded
    if (!isMetadataLoading) {
      if (setupDoc === null) {
        // Doc doesn't exist, this is the first run. Redirect to setup.
        router.push('/setup');
      } else {
        // Doc exists, setup is complete. Show login form.
        setIsCheckingSetup(false);
      }
    }
  }, [isMetadataLoading, setupDoc, router]);
  
  if (isCheckingSetup || isMetadataLoading) {
      return <LoadingScreen />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/40 p-4">
        <div className="absolute top-4 right-4">
            <LanguageSwitcher />
        </div>
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="rounded-full bg-primary p-3">
              <Building className="h-6 w-6 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">{t('login.title')}</CardTitle>
          <CardDescription>{t('login.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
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
