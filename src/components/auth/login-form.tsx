'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { LogIn } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { createSessionAction } from '@/app/actions';
import type { User } from '@/lib/types';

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
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      const userDocRef = doc(firestore, 'users', firebaseUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data() as Omit<User, 'id'>;
        const sessionUser: User = {
          id: firebaseUser.uid,
          ...userData,
        };
        await createSessionAction(sessionUser);
        
        // We use window.location.assign to force a full page reload after login.
        // This ensures all server components and middleware have the new session correctly.
        window.location.assign('/');

      } else {
        setError("Profil utilisateur introuvable dans la base de données.");
      }

    } catch (signInError: any) {
      if (signInError.code === 'auth/invalid-credential' || signInError.code === 'auth/user-not-found') {
        
        // Admin user creation logic
        const metadataRef = doc(firestore, 'metadata', 'user_setup');
        try {
            const metadataSnap = await getDoc(metadataRef);

            if (!metadataSnap.exists() || !metadataSnap.data()?.adminExists) {
                // No admin exists, proceed with creation
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                const user = userCredential.user;
                
                const newAdminData: Omit<User, 'id'> = {
                  email: username.trim(),
                  role: 'Admin',
                  warehouse: '',
                };

                await setDoc(doc(firestore, 'users', user.uid), newAdminData);

                // Set the flag to indicate admin has been created
                await setDoc(metadataRef, { adminExists: true });

                const sessionUser: User = {
                  id: user.uid,
                  ...newAdminData,
                };

                await createSessionAction(sessionUser);

                toast({
                  title: 'Compte Admin Créé',
                  description: 'Votre compte administrateur a été créé avec succès.',
                });
                
                // We use window.location.assign to force a full page reload after login.
                window.location.assign('/');

            } else {
                // Admin already exists, so the credentials are just wrong.
                setError(t('login.invalidCredentials'));
            }
        } catch (setupError: any) {
            console.error("Error during admin setup check:", setupError);
            setError(setupError.message);
        }

      } else {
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
