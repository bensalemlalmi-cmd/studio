'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, getDoc, writeBatch, type Firestore, collection } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { LogIn, UserPlus, CheckCircle } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { createSessionAction } from '@/app/actions';
import type { User } from '@/lib/types';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ForgotPasswordForm } from './forgot-password-form';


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
  const [showVerificationMessage, setShowVerificationMessage] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');

  // This is for the first admin setup only
  const [username, setUsername] = useState('');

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
  
  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    if (!auth || !firestore) {
        setError("Firebase not initialized.");
        setLoading(false);
        return;
    }

    const provider = new GoogleAuthProvider();
    try {
        const userCredential = await signInWithPopup(auth, provider);
        const firebaseUser = userCredential.user;

        const userDocRef = doc(firestore, 'users', firebaseUser.uid);
        const userDocSnap = await getDoc(userDocRef);

        let userProfile: Omit<User, 'id'>;

        if (!userDocSnap.exists()) {
            // This is a new user signing up with Google
            const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
            const metadataDoc = await getDoc(metadataDocRef);
            const isFirstAdmin = !(metadataDoc.exists() && metadataDoc.data().adminExists);

            if (isFirstAdmin) {
                // First user ever -> make them Admin
                const username = firebaseUser.email?.split('@')[0].toLowerCase() || firebaseUser.uid;
                userProfile = {
                    email: firebaseUser.email!,
                    username: username,
                    role: 'Admin',
                    warehouse: ''
                };
                
                const usernameLookupRef = doc(firestore, 'usernames', username);
                
                const batch = writeBatch(firestore);
                batch.set(userDocRef, userProfile);
                batch.set(usernameLookupRef, { email: userProfile.email, uid: firebaseUser.uid });
                batch.set(metadataDocRef, { adminExists: true, seedDataImported: false });
                await batch.commit();

                // Seed initial data for the first admin
                await seedInitialData(firestore);
                await setDoc(metadataDocRef, { seedDataImported: true }, { merge: true });
                toast({ title: "Bienvenue, Administrateur !", description: "Des exemples de données ont été ajoutés à votre application." });

            } else {
                // An admin already exists, this is an unauthorized sign-up
                setError(t('login.unauthorizedGoogleSignIn'));
                setLoading(false);
                await auth.signOut(); // Sign them out
                return;
            }
        } else {
            // Returning user
            userProfile = userDocSnap.data() as Omit<User, 'id'>;
        }

        // --- Session Creation for both new admin and returning user ---
        const sessionUser: User = { id: firebaseUser.uid, ...userProfile };
        await createSessionAction(sessionUser);
        router.push('/');

    } catch (error: any) {
        if (error.code === 'auth/popup-closed-by-user') {
            setError(t('login.popupClosed'));
        } else if (error.code === 'auth/account-exists-with-different-credential') {
             setError(t('login.emailInUseDifferentCredential'));
        } else {
            setError(error.message || 'An unknown error occurred during Google Sign-In.');
        }
    } finally {
        setLoading(false);
    }
  };


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    const emailToAuth = email.trim();
    const pass = password.trim();

    if (!emailToAuth || !pass) {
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
        const userCredential = await signInWithEmailAndPassword(auth, emailToAuth, pass);
        const firebaseUser = userCredential.user;
        const userDocSnap = await getDoc(doc(firestore, 'users', firebaseUser.uid));

        if (userDocSnap.exists()) {
            const userProfile = userDocSnap.data() as Omit<User, 'id'>;
            
            if (userProfile.role === 'Admin' && !firebaseUser.emailVerified) {
                setError(t('login.adminNotVerified'));
                await sendEmailVerification(firebaseUser); // Resend verification email
                toast({ title: t('login.verificationResent') });
                setLoading(false);
                return; 
            }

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

    if (!auth || !firestore) {
      setError("Firebase not initialized.");
      setLoading(false);
      return;
    }

    if (!email.trim() || !username.trim() || !password.trim()) {
        setError(t('login.allFieldsRequired'));
        setLoading(false);
        return;
    }
    
    const usernameRef = doc(firestore, "usernames", username.toLowerCase());
    const usernameSnap = await getDoc(usernameRef);
    if (usernameSnap.exists()) {
        setError(t('adminDashboard.usernameTaken'));
        setLoading(false);
        return;
    }

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        await sendEmailVerification(user);
        
        const newAdminData: Omit<User, 'id'> = { email: email.trim(), username: username.trim().toLowerCase(), role: 'Admin', warehouse: '' };
        const usernameLookupData = { email: email.trim(), uid: user.uid };
        const metadataDocRef = doc(firestore, 'metadata', 'user_setup');

        const batch = writeBatch(firestore);
        batch.set(doc(firestore, 'users', user.uid), newAdminData);
        batch.set(doc(firestore, 'usernames', username.trim().toLowerCase()), usernameLookupData);
        batch.set(metadataDocRef, { adminExists: true, seedDataImported: false });
        await batch.commit();
        
        await seedInitialData(firestore);
        await setDoc(metadataDocRef, { seedDataImported: true }, { merge: true });

        setVerificationEmail(email.trim());
        setShowVerificationMessage(true);

    } catch (signUpError: any) {
        if (signUpError.code === 'auth/email-already-in-use') {
            setError(t('login.emailInUse'));
        } else if (signUpError.code === 'auth/weak-password') {
            setError(t('login.weakPassword'));
        } else {
            setError(signUpError.message);
        }
    } finally {
        setLoading(false);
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
  
  if (showVerificationMessage) {
    return (
        <div className="space-y-4 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
            <h2 className="text-xl font-bold">{t('login.accountCreated')}</h2>
            <p className="text-sm text-muted-foreground">
                {t('login.verificationSent', { email: verificationEmail })}
            </p>
            <Button onClick={() => window.location.reload()} className="w-full">
                {t('login.continueToLogin')}
            </Button>
        </div>
    )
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
                <Label htmlFor="username">{t('login.usernameSetupLabel')}</Label>
                <Input id="username" name="username" type="text" autoComplete="username" placeholder={t('login.usernamePlaceholder')} required value={username} onChange={(e) => setUsername(e.target.value)} />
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

        <div className="relative">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                    {t('login.orContinueWith')}
                </span>
            </div>
        </div>

        <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading}>
            <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 381.5 512 244 512 111.8 512 0 400.2 0 261.8 0 123.8 111.8 14 244 14c77.3 0 143.3 31.4 191.1 82.1l-73.2 71.7c-25.5-24.3-60.6-39.3-117.9-39.3-104.1 0-188.3 84.8-188.3 189.3s84.2 189.3 188.3 189.3c110.4 0 166.8-76.2 172.9-116.9H244v-90.2h244z"></path></svg>
            {t('login.signInWithGoogle')}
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
