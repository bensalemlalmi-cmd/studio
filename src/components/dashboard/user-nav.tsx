'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import type { User } from '@/lib/types';
import { logoutAction } from '@/app/actions';
import { LogOut } from 'lucide-react';
import { useLanguage } from '@/context/language-provider';
import { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export function UserNav({ user }: { user: User }) {
  const { t } = useLanguage();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    // Render a placeholder on the server and during the initial client render
    // to prevent hydration mismatch.
    return <Skeleton className="h-10 w-10 rounded-full" />;
  }

  const username = user?.email || '';
  const initials = username.substring(0, 2).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full">
          <Avatar className="h-10 w-10">
            <AvatarImage src={`https://avatar.vercel.sh/${username}@inventory.system.png`} alt={`@${username}`} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{username}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user?.role}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <form action={logoutAction}>
            <DropdownMenuItem asChild>
                <button type="submit" className="w-full flex items-center cursor-pointer">
                     <LogOut className="mr-2 h-4 w-4" />
                    <span>{t('userNav.logout')}</span>
                </button>
            </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
