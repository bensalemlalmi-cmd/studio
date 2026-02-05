'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, getAdditionalUserInfo } from 'firebase/auth';
import { doc, setDoc, getDoc, writeBatch, type Firestore } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { LogIn, UserPlus } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { createSessionAction } from '@/app/actions';
import type { User } from '@/lib/types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ForgotPasswordForm } from './forgot-password-form';
import { PlaceHolderImages } from '@/lib/placeholder-images';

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
  const [loading, setLoading] = useState(false);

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

  const handleGoogleSignIn = async () => {
    if (!auth || !firestore) {
        setError("Firebase not initialized.");
        return;
    }
    setLoading(true);
    setError(null);

    const provider = new GoogleAuthProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        const firebaseUser = result.user;
        const additionalInfo = getAdditionalUserInfo(result);

        const userDocRef = doc(firestore, 'users', firebaseUser.uid);
        let userDocSnap = await getDoc(userDocRef);

        let sessionUser: User;

        if (!userDocSnap.exists()) {
             // This is a new user, create their profile
            const username = firebaseUser.email ? firebaseUser.email.split('@')[0] : `user_${Date.now()}`;
            
            // Check if this is the very first user to determine role
            const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
            const metadataDoc = await getDoc(metadataDocRef);
            
            const isFirstUser = !metadataDoc.exists() || !metadataDoc.data()?.adminExists;
            const role = isFirstUser ? 'Admin' : 'Employé';

            const newUserProfile: Omit<User, 'id'> = {
                email: firebaseUser.email!,
                username: username,
                role: role,
                warehouse: '',
            };
            
            const batch = writeBatch(firestore);
            batch.set(userDocRef, newUserProfile);
            batch.set(doc(firestore, 'usernames', username), { email: firebaseUser.email!, uid: firebaseUser.uid });

            if (isFirstUser) {
                batch.set(metadataDocRef, { adminExists: true });
                await seedInitialData(firestore);
            }
            
            await batch.commit();

            sessionUser = { id: firebaseUser.uid, ...newUserProfile };
            toast({ title: t('login.accountCreated'), description: t('adminDashboard.userCreatedSuccess') });

        } else {
            // Existing user, just log them in
            const userProfile = userDocSnap.data() as Omit<User, 'id'>;
            sessionUser = { id: firebaseUser.uid, ...userProfile };
        }

        await createSessionAction(sessionUser);
        router.push('/');

    } catch (error: any) {
        if (error.code === 'auth/account-exists-with-different-credential') {
            setError('An account already exists with the same email address but different sign-in credentials.');
        } else if (error.code === 'auth/popup-closed-by-user') {
            // This is not really an error, user just closed the popup
            setError(null);
        } else if (error.code === 'auth/operation-not-allowed') {
            setError('Google Sign-In is not enabled for this project. Please contact the administrator.');
        }
        else {
            setError(error.message || 'An unknown error occurred during Google sign-in.');
        }
    } finally {
        setLoading(false);
    }
  };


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

        <div className="relative">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                Or continue with
                </span>
            </div>
        </div>

        <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading}>
            {/* SVG for Google Icon */}
            <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
                <path fill="currentColor" d="M488 261.8C488 403.3 381.5 512 244 512 110.3 512 0 401.8 0 265.8 0 129.8 110.3 20 244 20c66.3 0 122.2 25.8 165.2 65.8L351.6 149c-32.2-29-73-48-117.6-48-91.8 0-166 76.5-166 169.5s74.2 169.5 166 169.5c98.1 0 151.7-65.2 156.4-123.5H244v-91.2h244z"></path>
            </svg>
            {t('login.googleSignIn')}
        </Button>
        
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
