'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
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

// This is the fixed domain that will be appended to usernames.
const AUTH_DOMAIN = process.env.NEXT_PUBLIC_AUTH_DOMAIN || '@inventory.system';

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

  const [username, setUsername] = useState('');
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
    
    if (!username.trim() || !password.trim()) {
        setError(t('login.invalidCredentials'));
        setLoading(false);
        return;
    }

    if (password.length < 6) {
        setError(t('login.weakPassword'));
        setLoading(false);
        return;
    }

    const email = `${username.trim()}${AUTH_DOMAIN}`;

    try {
      // 1. Try to sign in
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      // --- Seeding logic for existing user ---
      const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
      const metadataDoc = await getDoc(metadataDocRef);

      if (!metadataDoc.exists() || !metadataDoc.data().seedDataImported) {
          if (firebaseUser) {
              const userDocSnapForRole = await getDoc(doc(firestore, 'users', firebaseUser.uid));
              if (userDocSnapForRole.exists() && userDocSnapForRole.data().role === 'Admin') {
                await seedInitialData(firestore);
                await setDoc(metadataDocRef, { adminExists: true, seedDataImported: true }, { merge: true });
                toast({ title: "Données initiales créées", description: "Des exemples de données ont été ajoutés à votre application." });
              }
          }
      }
      // --- End seeding logic ---

      const userDocSnap = await getDoc(doc(firestore, 'users', firebaseUser.uid));

      if (userDocSnap.exists()) {
        const sessionUser: User = { id: firebaseUser.uid, ...userDocSnap.data() } as User;
        await createSessionAction(sessionUser);
        router.push('/');
      } else {
         // Recovery for existing Auth user but missing Firestore doc.
         const newUserDocData: Omit<User, 'id'> = { email: username.trim(), role: 'Admin', warehouse: '' };
         await setDoc(doc(firestore, 'users', firebaseUser.uid), newUserDocData);
         const sessionUser: User = { id: firebaseUser.uid, ...newUserDocData };
         await createSessionAction(sessionUser);
         router.push('/');
      }
    } catch (signInError: any) {
      // Sign in failed. Let's try to sign up instead.
      if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/invalid-credential') {
        const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
        try {
          // Check if any user exists to prevent creating multiple admins
          const metadataDoc = await getDoc(metadataDocRef);
          if (metadataDoc.exists() && metadataDoc.data().adminExists) {
              setError(t('login.invalidCredentials')); // If admin exists, don't create a new one, just fail.
              setLoading(false);
              return;
          }

          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const user = userCredential.user;
          const newAdminData: Omit<User, 'id'> = { email: username.trim(), role: 'Admin', warehouse: '' };
          
          await setDoc(doc(firestore, 'users', user.uid), newAdminData);

          // --- SEED INITIAL DATA ---
          await seedInitialData(firestore);
          await setDoc(metadataDocRef, { adminExists: true, seedDataImported: true }, { merge: true });
          // --- END SEEDING ---

          toast({ title: 'Compte Admin Créé', description: 'Votre compte administrateur a été créé avec succès et des données initiales ont été chargées.' });
          
          const sessionUser: User = { id: user.uid, ...newAdminData };
          await createSessionAction(sessionUser);
          router.push('/');

        } catch (signUpError: any) {
          if (signUpError.code === 'auth/email-already-in-use') {
            // This is the true "invalid password" case.
            // Sign in failed, and sign up failed because email exists.
            setError(t('login.invalidCredentials'));
          } else {
            // Another sign up error like weak password
            setError(signUpError.message);
          }
        }
      } else {
        // Other sign in errors
        setError(signInError.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="username">{t('login.usernameLabel')}</Label>
            <Input 
            id="username" 
            name="username" 
            type="text"
            placeholder="admin"
            required 
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            />
        </div>
        <div className="space-y-2">
            <Label htmlFor="password">{t('login.passwordLabel')}</Label>
            <Input 
            id="password" 
            name="password" 
            type="password" 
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
