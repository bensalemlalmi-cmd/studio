'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import type { User } from '@/lib/types';
import { logoutAction } from '@/app/actions';
import { LogOut } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { Skeleton } from '@/components/ui/skeleton';

export function UserNav({ user }: { user: User }) {
  const { t } = useLanguage();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const username = user?.email || '';
  const initials = username.substring(0, 2).toUpperCase();

  if (!isClient) {
    return <Skeleton className="h-10 w-28 rounded-md" />;
  }

  return (
    <div className="flex items-center gap-4">
        <div className="text-right">
            <p className="text-sm font-medium leading-none">{username}</p>
            <p className="text-xs leading-none text-muted-foreground">{user?.role}</p>
        </div>
        <Avatar>
            <AvatarImage src={`https://avatar.vercel.sh/${username}@inventory.system.png`} alt={`@${username}`} />
            <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
                <LogOut className="mr-2 h-4 w-4" />
                {t('userNav.logout')}
            </Button>
        </form>
    </div>
  );
}
