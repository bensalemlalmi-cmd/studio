'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LogIn } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { createSessionAction } from '@/app/actions';
import type { User } from '@/lib/types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ForgotPasswordForm } from './forgot-password-form';

export function LoginForm() {
  const { t } = useLanguage();
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();

  const [identifier, setIdentifier] = useState(''); // Can be email or username
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    if (!identifier || !password) {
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
        let emailToSignIn = identifier;

        // Check if identifier is a username by trying to look it up.
        if (!identifier.includes('@')) {
            const usernameRef = doc(firestore, 'usernames', identifier.toLowerCase());
            const usernameSnap = await getDoc(usernameRef);
            if (usernameSnap.exists()) {
                emailToSignIn = usernameSnap.data().email;
            } else {
                // If username lookup fails, we still try to sign in with the identifier,
                // in case it's a very old account or an email without '@'.
                // The final auth error will be the source of truth.
            }
        }
        
        const userCredential = await signInWithEmailAndPassword(auth, emailToSignIn, password);
        const firebaseUser = userCredential.user;
        const userDocSnap = await getDoc(doc(firestore, 'users', firebaseUser.uid));

        if (userDocSnap.exists()) {
            const userProfile = userDocSnap.data() as Omit<User, 'id'>;
            const sessionUser: User = { id: firebaseUser.uid, ...userProfile };
            await createSessionAction(sessionUser);
            router.push('/');
            router.refresh();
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


  return (
    <div className="space-y-4">
        <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="identifier">{t('login.usernameOrEmailLabel')}</Label>
                <Input 
                id="identifier" 
                name="identifier" 
                type="text"
                autoComplete="username"
                placeholder={t('login.usernameOrEmailPlaceholder')}
                required 
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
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
