'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, writeBatch } from 'firebase/firestore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2 } from 'lucide-react';
import { createSessionAction } from '@/app/actions';
import type { User } from '@/lib/types';
import { collection } from 'firebase/firestore';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const setupSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').regex(/^[a-z0-9_.-]+$/, 'Username can only contain lowercase letters, numbers, and . - _'),
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

type SetupFormValues = z.infer<typeof setupSchema>;

async function seedInitialData(firestore: any) {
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


export function SetupForm() {
  const { t } = useLanguage();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SetupFormValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: { email: "", password: "", username: "" },
  });

  const onSubmit = async (values: SetupFormValues) => {
    if (!auth || !firestore) {
      setFormError("Firebase not available.");
      return;
    }

    setFormError(null);

    try {
      // 1. Create the user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;

      // 2. Create user profile, username lookup, and metadata in Firestore
      const batch = writeBatch(firestore);

      const userProfile: Omit<User, 'id'> = {
        email: user.email!,
        username: values.username,
        role: 'Admin',
        warehouse: '', // Admin is not tied to a warehouse
      };
      const userDocRef = doc(firestore, 'users', user.uid);
      batch.set(userDocRef, userProfile);

      const usernameDocRef = doc(firestore, 'usernames', values.username);
      batch.set(usernameDocRef, { email: user.email, uid: user.uid });

      const metadataDocRef = doc(firestore, 'metadata', 'user_setup');
      batch.set(metadataDocRef, { adminExists: true, seedDataImported: true });
      
      // 3. Seed initial data
      await seedInitialData(firestore);
      
      // 4. Commit all writes to Firestore
      await batch.commit();
      
      // 5. Create session and redirect
      const sessionUser: User = { id: user.uid, ...userProfile };
      await createSessionAction(sessionUser);

      toast({ title: t('login.accountCreated') });
      router.push('/');
      router.refresh();

    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        setFormError(t('login.emailInUse'));
      } else if (error.code === 'auth/weak-password') {
        setFormError(t('login.weakPassword'));
      } else {
        setFormError(error.message);
      }
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('login.usernameSetupLabel')}</FormLabel>
              <FormControl>
                <Input placeholder={t('login.usernamePlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('login.emailLabel')}</FormLabel>
              <FormControl>
                <Input type="email" placeholder={t('login.emailPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('login.passwordLabel')}</FormLabel>
              <FormControl>
                <Input type="password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {t('login.createAdminAccount')}
        </Button>
      </form>
    </Form>
  );
}
