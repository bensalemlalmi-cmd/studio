'use client';

import { useState, useEffect } from 'react';
import { LoginForm } from '@/components/auth/login-form';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Building, Cog, Save, X, Loader2 } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { LanguageSwitcher } from '@/components/language-switcher';
import { AUTH_DOMAIN } from '@/lib/config';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useFirestore } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function LoginPage() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const firestore = useFirestore();
  
  const [authDomain, setAuthDomain] = useState(AUTH_DOMAIN);
  const [isEditingDomain, setIsEditingDomain] = useState(false);
  const [domainInput, setDomainInput] = useState(authDomain);
  const [isSetupComplete, setIsSetupComplete] = useState<boolean | null>(null);

  // Effect to load stored domain from localStorage
  useEffect(() => {
    const storedDomain = localStorage.getItem('auth_domain');
    if (storedDomain) {
      setAuthDomain(storedDomain);
      setDomainInput(storedDomain);
    }
  }, []);

  // Effect to check if initial setup is done
  useEffect(() => {
    if (!firestore) return;

    const checkSetupStatus = async () => {
        try {
            const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
            const metadataDoc = await getDoc(metadataDocRef);
            if (metadataDoc.exists() && metadataDoc.data().adminExists) {
                setIsSetupComplete(true);
            } else {
                setIsSetupComplete(false);
            }
        } catch (error) {
            console.error("Error checking setup status:", error);
            // Assume setup is not complete if there's an error, to be safe
            setIsSetupComplete(false);
        }
    };

    checkSetupStatus();
  }, [firestore]);


  const handleDomainSave = () => {
    if (!domainInput.startsWith('@')) {
      toast({ variant: 'destructive', title: 'Invalid Domain', description: 'Domain must start with @' });
      return;
    }
    setAuthDomain(domainInput);
    localStorage.setItem('auth_domain', domainInput);
    setIsEditingDomain(false);
    toast({ title: t('adminDashboard.success'), description: `${t('login.domainUpdated')} ${domainInput}` });
  };
  
  const renderDomainSettings = () => {
    if (isSetupComplete === null) {
        return <div className="flex items-center justify-center text-sm text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" /></div>;
    }

    if (isSetupComplete) {
        return <p className="text-xs text-muted-foreground">{t('login.companyDomain')}: {authDomain}</p>
    }
    
    if (isEditingDomain) {
      return (
        <div className="space-y-2 text-left">
            <Label htmlFor="domain-input">{t('login.domainSettings')}</Label>
            <div className="flex items-center gap-2">
                <Input 
                    id="domain-input"
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    placeholder="@company.com"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleDomainSave();
                        }
                    }}
                />
                <Button size="icon" onClick={handleDomainSave} aria-label="Save domain"><Save className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" onClick={() => { setIsEditingDomain(false); setDomainInput(authDomain); }} aria-label="Cancel domain edit"><X className="h-4 w-4"/></Button>
            </div>
             <p className="text-xs text-muted-foreground">{t('login.domainSetupWarning')}</p>
        </div>
      );
    }

    return (
        <Button variant="link" className="text-xs text-muted-foreground h-auto p-1" onClick={() => setIsEditingDomain(true)}>
            <Cog className="mr-2 h-3 w-3" />
            <span>{t('login.domainSettings')} ({authDomain})</span>
        </Button>
    );
  };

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
          <LoginForm authDomain={authDomain} />
        </CardContent>
        <CardFooter className="flex-col items-stretch text-center text-sm pt-4 border-t">
          {renderDomainSettings()}
        </CardFooter>
      </Card>
    </div>
  );
}
