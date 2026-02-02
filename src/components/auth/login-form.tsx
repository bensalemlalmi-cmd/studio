'use client';

import { useState } from 'react';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInAnonymously } from 'firebase/auth';
import { doc, setDoc, getDocs, collection, query, limit } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { LogIn, User as UserIcon } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { Separator } from '../ui/separator';

export function LoginForm() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();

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

    try {
      // Try to sign in first
      await signInWithEmailAndPassword(auth, email, password);
      // onAuthStateChanged will handle the redirect via the middleware
      toast({
        title: 'Connexion réussie',
        description: `Bienvenue!`,
      });
      window.location.assign('/');

    } catch (signInError: any) {
      // If user not found, try to create a new account
      if (signInError.code === 'auth/user-not-found' || signInError.code === 'auth/invalid-credential') {
        try {
          const usersCollection = collection(firestore, 'users');
          const existingUsers = await getDocs(usersCollection);
          
          // Only create new user if there are no users yet (first admin)
          if (existingUsers.empty) {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // Create user document in Firestore
            await setDoc(doc(firestore, 'users', user.uid), {
              email: user.email,
              role: 'Admin',
              warehouse: ''
            });

            toast({
              title: 'Compte Admin Créé',
              description: 'Votre compte administrateur a été créé avec succès.',
            });
            window.location.assign('/');
          } else {
            // If users exist, don't create a new one, just show invalid credentials error
            setError(t('login.invalidCredentials'));
          }
        } catch (signUpError: any) {
          setError(signUpError.message);
        }
      } else {
        // Handle other sign-in errors (wrong password, etc.)
         setError(t('login.invalidCredentials'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setError(null);
     if (!auth || !firestore) {
      setError("Firebase not initialized. Please try again later.");
      setLoading(false);
      return;
    }

    try {
        const storesQuery = query(collection(firestore, 'stores'), limit(1));
        const storesSnapshot = await getDocs(storesQuery);

        if (storesSnapshot.empty) {
            throw new Error("Aucun entrepôt trouvé. Un administrateur doit d'abord créer un entrepôt.");
        }
        const defaultWarehouse = storesSnapshot.docs[0].data().storeName;

        const userCredential = await signInAnonymously(auth);
        const user = userCredential.user;
        
        await setDoc(doc(firestore, 'users', user.uid), {
            email: `guest_${user.uid.slice(0, 8)}@example.com`,
            role: 'Employé',
            warehouse: defaultWarehouse
        });

        toast({
            title: 'Connexion réussie',
            description: `Bienvenue en tant qu'invité !`,
        });
        window.location.assign('/');

    } catch (error: any) {
        setError(error.message);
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
            placeholder="admin@example.com"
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
                <Separator />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                Ou
                </span>
            </div>
        </div>
        <Button variant="outline" className="w-full" onClick={handleGuestLogin} disabled={loading}>
            <UserIcon className="mr-2 h-4 w-4" />
            Entrer en tant qu'invité
        </Button>
    </div>
  );
}
