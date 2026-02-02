'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDocs, collection, query, where, limit } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { LogIn } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';

// This is the fixed domain that will be appended to usernames.
const AUTH_DOMAIN = '@inventory.system';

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
      await signInWithEmailAndPassword(auth, email, password);
      toast({
        title: 'Connexion réussie',
        description: `Bienvenue!`,
      });
      router.push('/');

    } catch (signInError: any) {
      if (signInError.code === 'auth/invalid-credential') {
        try {
          // Check if an Admin user already exists.
          const usersCollection = collection(firestore, 'users');
          const adminQuery = query(usersCollection, where('role', '==', 'Admin'), limit(1));
          const adminSnapshot = await getDocs(adminQuery);
          
          // If no admin exists, we can try to create one.
          if (adminSnapshot.empty) {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            await setDoc(doc(firestore, 'users', user.uid), {
              email: user.email,
              role: 'Admin',
              warehouse: ''
            });

            toast({
              title: 'Compte Admin Créé',
              description: 'Votre compte administrateur a été créé avec succès.',
            });
            router.push('/');
          } else {
            // An admin exists, so this was just a wrong password.
            setError(t('login.invalidCredentials'));
          }
        } catch (signUpError: any) {
           if (signUpError.code === 'auth/email-already-in-use') {
              // This means an Auth user exists but their Firestore doc might be missing or wrong.
              // For the user, it's just invalid credentials.
              setError(t('login.invalidCredentials'));
           } else {
              // Handle other sign-up errors, though weak-password should be caught earlier.
              setError(signUpError.message);
           }
        }
      } else {
        // Handle other sign-in errors (auth/too-many-requests, etc.)
         setError(t('login.invalidCredentials'));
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
