'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, writeBatch, type Firestore } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { LogIn } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { createSessionAction } from '@/app/actions';
import type { User } from '@/lib/types';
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!auth || !firestore) {
      setError("Firebase not initialized. Please try again later.");
      setLoading(false);
      return;
    }
    
    if (!email.trim() || !password.trim()) {
        setError(t('login.invalidCredentials'));
        setLoading(false);
        return;
    }

    try {
      // 1. Try to sign in
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
      const metadataDoc = await getDoc(metadataDocRef);
      const adminAlreadyExists = metadataDoc.exists() && metadataDoc.data().adminExists;

      // 1a. Check if email is verified (ONLY for first admin)
      if (!firebaseUser.emailVerified && !adminAlreadyExists) {
        await sendEmailVerification(firebaseUser);
        setError(t('login.emailNotVerifiedResent'));
        setLoading(false);
        return;
      }

      // 1b. --- Seeding logic for first VERIFIED admin login ---
      if (adminAlreadyExists && !metadataDoc.data().seedDataImported) {
          const userDocSnapForRole = await getDoc(doc(firestore, 'users', firebaseUser.uid));
          if (userDocSnapForRole.exists() && userDocSnapForRole.data().role === 'Admin') {
            await seedInitialData(firestore);
            await setDoc(metadataDocRef, { seedDataImported: true }, { merge: true });
            toast({ title: "Données initiales créées", description: "Des exemples de données ont été ajoutés à votre application." });
          }
      }
      // --- End seeding logic ---

      // 1c. Get user data and create session
      const userDocSnap = await getDoc(doc(firestore, 'users', firebaseUser.uid));

      if (userDocSnap.exists()) {
        const sessionUser: User = { id: firebaseUser.uid, ...userDocSnap.data() } as User;
        await createSessionAction(sessionUser);
        router.push('/');
      } else {
         setError("User profile not found. Please contact an administrator.");
      }
    } catch (signInError: any) {
      // 2. Sign-in failed, check if it's because the user doesn't exist.
      if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/invalid-credential') {
        const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
        try {
          const metadataDoc = await getDoc(metadataDocRef);
          if (metadataDoc.exists() && metadataDoc.data().adminExists) {
              // Admin already exists, so it's just wrong credentials.
              setError(t('login.invalidCredentials'));
              setLoading(false);
              return;
          }

          // 2a. Create the first Admin user in Auth
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const user = userCredential.user;
          
          // 2b. Send verification email
          await sendEmailVerification(user);
          
          // 2c. Create user document in Firestore and mark admin as existing
          const newAdminData: Omit<User, 'id'> = { email: email.trim(), role: 'Admin', warehouse: '' };
          await setDoc(doc(firestore, 'users', user.uid), newAdminData);
          await setDoc(metadataDocRef, { adminExists: true, seedDataImported: false }, { merge: true });

          // 2d. Inform user to verify email - DO NOT LOG IN
          toast({ title: t('login.accountCreated'), description: t('login.verificationEmailSent') });
          setError(t('login.verificationEmailSent'));

        } catch (signUpError: any) {
          if (signUpError.code === 'auth/email-already-in-use') {
            setError(t('login.invalidCredentials'));
          } else if (signUpError.code === 'auth/weak-password') {
             setError(t('login.weakPassword'));
          } else {
            setError(signUpError.message);
          }
        }
      } else {
        setError(signInError.message || t('login.invalidCredentials'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="email">{t('login.usernameLabel')}</Label>
            <Input 
            id="email" 
            name="email" 
            type="email"
            autoComplete="email"
            placeholder={t('login.usernamePlaceholder')}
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
    </div>
  );
}
