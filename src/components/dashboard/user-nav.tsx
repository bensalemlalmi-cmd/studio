'use client';

import { useState, useEffect } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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

  // Defensively handle cases where user or user.email might not be defined during render cycles.
  const username = user?.email || '';
  const initials = username.substring(0, 2).toUpperCase();

  if (!isClient) {
    return <Skeleton className="h-10 w-10 rounded-full" />;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="overflow-hidden rounded-full">
          <Avatar>
            <AvatarImage src={`https://avatar.vercel.sh/${username}@inventory.system.png`} alt={`@${username}`} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{username}</p>
            <p className="text-xs leading-none text-muted-foreground">{user?.role}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <form action={logoutAction}>
            <button type="submit" className="w-full">
                <DropdownMenuItem className="cursor-pointer">
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>{t('userNav.logout')}</span>
                </DropdownMenuItem>
            </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
