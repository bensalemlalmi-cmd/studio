'use client';

import { useFormStatus } from 'react-dom';
import { loginAction } from '@/app/actions';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useActionState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { LogIn } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { useRouter } from 'next/navigation';

function SubmitButton() {
  const { pending } = useFormStatus();
  const { t } = useLanguage();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? t('login.signingInButton') : t('login.signInButton')}
      <LogIn className="ml-2 h-4 w-4" />
    </Button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, undefined);
  const { toast } = useToast();
  const { t } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    // On success, redirect to the home page. The middleware will handle the rest.
    if (state?.success) {
        toast({
            title: 'Connexion réussie',
            description: `Bienvenue, ${state.user.username}!`,
        });
        router.push('/'); // Navigate to home, middleware will intercept.
    }
    // On error, show a toast.
    else if (state?.message) {
      toast({
        variant: 'destructive',
        title: t('login.loginFailedTitle'),
        description: state.message === 'Invalid username or password' ? t('login.invalidCredentials') : state.message,
      });
    }
  }, [state, toast, t, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="username">{t('login.usernameLabel')}</Label>
        <Input 
          id="username" 
          name="username" 
          placeholder={t('login.usernamePlaceholder')}
          required 
        />
        {state?.errors?.username && (
          <p className="text-sm text-destructive">{state.errors.username.join(', ')}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">{t('login.passwordLabel')}</Label>
        <Input 
          id="password" 
          name="password" 
          type="password" 
          placeholder="••••••••" 
          required 
        />
        {state?.errors?.password && (
          <p className="text-sm text-destructive">{state.errors.password.join(', ')}</p>
        )}
      </div>
      {state?.message && !state?.errors && (
         <Alert variant="destructive">
           <AlertDescription>{state.message === 'Invalid username or password' ? t('login.invalidCredentials') : state.message}</AlertDescription>
         </Alert>
      )}
      <SubmitButton />
    </form>
  );
}
