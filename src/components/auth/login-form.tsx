'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc, writeBatch, type Firestore, collection } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { LogIn, UserPlus } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { createSessionAction } from '@/app/actions';
import type { User } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ForgotPasswordForm } from './forgot-password-form';
import { firebaseConfig } from '@/firebase/config';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';


async function seedInitialData(firestore: Firestore) {
  const batch = writeBatch(firestore);

  const storesData = [{ storeName: "Magasin Principal" }, { storeName: "Magasin Secondaire" }];
  storesData.forEach(store => {
      const storeRef = doc(collection(firestore, "stores"));
      batch.set(storeRef, store);
  });

  const unitsData = [{ name: "Pièce" }, { name: "Kg" }, { name: "Litre" }, { name: "Mètre" }, { name: "Jeu" }];
  unitsData.forEach(unit => {
      const unitRef = doc(collection(firestore, "units"));
      batch.set(unitRef, unit);
  });

  const vehiclesData = [
      { registrationNumber: "12345-116-01", type: "Camion" },
      { registrationNumber: "54321-116-02", type: "Voiture" }
  ];
  vehiclesData.forEach(vehicle => {
      const vehicleRef = doc(collection(firestore, "vehicles"));
      batch.set(vehicleRef, vehicle);
  });

  const beneficiariesData = [{ name: "Service A" }, { name: "Service B" }];
  beneficiariesData.forEach(beneficiary => {
      const beneficiaryRef = doc(collection(firestore, "beneficiaries"));
      batch.set(beneficiaryRef, beneficiary);
  });

  const itemsData = [
      { itemName: "Filtre à air", category: "Filtres", qty: 50, pmp: 850.50, unit: "Pièce", minStock: 10, imagePath: PlaceHolderImages[0].imageUrl, imageHint: PlaceHolderImages[0].imageHint, supplier: 'Fournisseur A' },
      { itemName: "Huile Moteur 10W40", category: "Lubrifiants", qty: 100, pmp: 3200.00, unit: "Litre", minStock: 20, imagePath: PlaceHolderImages[1].imageUrl, imageHint: PlaceHolderImages[1].imageHint, supplier: 'Fournisseur B' },
      { itemName: "Pneu 205/55 R16", category: "Pneumatiques", qty: 24, pmp: 12500.00, unit: "Pièce", minStock: 8, imagePath: PlaceHolderImages[2].imageUrl, imageHint: PlaceHolderImages[2].imageHint, supplier: 'Fournisseur A' },
  ];

  itemsData.forEach((item, index) => {
      const itemRef = doc(collection(firestore, "inventoryItems"));
      batch.set(itemRef, {
          ...item,
          warehouse: "Magasin Principal",
          entryDate: new Date().toISOString(),
          barcode: `BC${Date.now().toString().slice(-6)}${Math.floor(Math.random()*100)}`,
          ref: `${item.category.substring(0,3).toUpperCase()}-00${index+1}`
      });
  });

  await batch.commit();
}

export function LoginForm() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminExists, setAdminExists] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkAdminStatus() {
      if (!firestore) return;
      try {
        const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
        const metadataDoc = await getDoc(metadataDocRef);
        setAdminExists(metadataDoc.exists() && metadataDoc.data().adminExists);
      } catch (e) {
        setError("Could not connect to the database.");
      } finally {
        setLoading(false);
      }
    }
    checkAdminStatus();
  }, [firestore]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    if (!email || !password) {
        setError(t('login.invalidCredentials'));
        setLoading(false);
        return;
    }
    if (!auth || !firestore) {
        setError("Firebase not initialized.");
        setLoading(false);
        return;
    }

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        const userDocSnap = await getDoc(doc(firestore, 'users', firebaseUser.uid));

        if (userDocSnap.exists()) {
            const userProfile = userDocSnap.data() as Omit<User, 'id'>;
            const sessionUser: User = { id: firebaseUser.uid, ...userProfile };
            await createSessionAction(sessionUser);
            router.push('/');
        } else {
            setError(t('login.invalidCredentials'));
        }
    } catch (error: any) {
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/invalid-email') {
            setError(t('login.invalidCredentials'));
        } else {
             setError(error.message || t('login.invalidCredentials'));
        }
    } finally {
        setLoading(false);
    }
  };

  const handleFirstAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password) {
        setError(t('login.allFieldsRequired'));
        setLoading(false);
        return;
    }

    const tempAppName = `temp-admin-creation-${Date.now()}`;
    const tempApp = initializeApp(firebaseConfig, tempAppName);
    const tempAuth = getAuth(tempApp);

    try {
        const userCredential = await createUserWithEmailAndPassword(tempAuth, email, password);
        const user = userCredential.user;
        
        const username = email.split('@')[0];
        const newAdminData: Omit<User, 'id'> = { email, username, role: 'Admin', warehouse: '' };
        
        const metadataDocRef = doc(firestore, 'metadata', 'user_setup');

        const batch = writeBatch(firestore);
        batch.set(doc(firestore, 'users', user.uid), newAdminData);
        batch.set(metadataDocRef, { adminExists: true, seedDataImported: false });
        
        await batch.commit();
        await seedInitialData(firestore);
        await setDoc(metadataDocRef, { seedDataImported: true }, { merge: true });

        const sessionUser: User = { id: user.uid, ...newAdminData };
        await createSessionAction(sessionUser);
        router.push('/');

    } catch (signUpError: any) {
        if (signUpError.code === 'auth/email-already-in-use') {
            setError(t('login.emailInUse'));
        } else if (signUpError.code === 'auth/weak-password') {
            setError(t('login.weakPassword'));
        } else {
            setError(signUpError.message);
        }
         setLoading(false);
    } finally {
        await deleteApp(tempApp);
    }
  };

  if (loading) {
    return (
        <div className="space-y-4 animate-pulse">
            <div className="space-y-2"><div className="h-4 bg-muted rounded w-1/4"></div><div className="h-10 bg-muted rounded"></div></div>
            <div className="space-y-2"><div className="h-4 bg-muted rounded w-1/4"></div><div className="h-10 bg-muted rounded"></div></div>
            <div className="h-10 bg-muted rounded"></div>
        </div>
    );
  }

  if (adminExists === false) {
    return (
        <div className="space-y-4">
             <div className="text-center mb-4">
                <h2 className="text-xl font-bold">{t('login.setupTitle')}</h2>
                <p className="text-sm text-muted-foreground">{t('login.setupDescription')}</p>
             </div>
            <form onSubmit={handleFirstAdminSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="email">{t('login.emailLabel')}</Label>
                <Input id="email" name="email" type="email" autoComplete="email" placeholder={t('login.emailPlaceholder')} required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">{t('login.passwordLabel')}</Label>
                <Input id="password" name="password" type="password" autoComplete="new-password" placeholder="••••••••" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <Button type="submit" className="w-full" disabled={loading}>
                <UserPlus className="mr-2 h-4 w-4" />
                {loading ? t('login.creatingAccount') : t('login.createAdminAccount')}
            </Button>
            </form>
        </div>
    );
  }

  return (
    <div className="space-y-4">
        <form onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="email">{t('login.emailLabel')}</Label>
            <Input 
            id="email" 
            name="email" 
            type="email"
            autoComplete="email"
            placeholder={t('login.emailPlaceholder')}
            required 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            />
        </div>
        <div className="space-y-2">
            <Label htmlFor="password">{t('login.passwordLabel')}</Label>
            <Input 
            id="password" 
            name="password" 
            type="password"
            autoComplete="current-password"
            placeholder="••••••••" 
            required 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            />
        </div>
        {error && (
            <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
            </Alert>
        )}
        <Button type="submit" className="w-full" disabled={loading}>
            <LogIn className="mr-2 h-4 w-4" />
            {loading ? t('login.signingInButton') : t('login.signInButton')}
        </Button>
        </form>
        
         <div className="mt-4 text-center text-sm">
            <Dialog>
                <DialogTrigger asChild>
                <Button variant="link" className="p-0 h-auto">
                    {t('login.forgotPassword')}
                </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('login.resetPasswordTitle')}</DialogTitle>
                    <DialogDescription>
                    {t('login.resetPasswordDescription')}
                    </DialogDescription>
                </DialogHeader>
                <ForgotPasswordForm />
                </DialogContent>
            </Dialog>
        </div>
    </div>
  );
}
