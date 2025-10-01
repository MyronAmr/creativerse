'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LayoutDashboard, LogOut, User as UserIcon, Settings, History, Shield } from 'lucide-react';
import { useI18n } from '@/contexts/i18n-context';
import { NotificationsBell } from './notifications-bell';

export function UserNav() {
  const { user, logout, isAuthenticated } = useAuth();
  const { t } = useI18n();

  if (!isAuthenticated || !user) {
    return (
      <div className='flex items-center space-x-2'>
        <Button asChild>
          <Link href="/auth">{t('header.login')}</Link>
        </Button>
        <Button asChild variant="secondary">
            <Link href="/auth">{t('header.signUp')}</Link>
        </Button>
      </div>
    );
  }

  const getInitials = (name: string) => {
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`;
    }
    return names[0].substring(0, 2);
  };

  return (
    <div className="flex items-center gap-2">
      {(user.role === 'admin' || user.role === 'owner') && <NotificationsBell />}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            {(user.role === 'admin' || user.role === 'owner') && (
              <DropdownMenuItem asChild>
                  <Link href="/admin">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>{t('header.adminPanel')}</span>
                  </Link>
              </DropdownMenuItem>
            )}
            {user.role === 'customer' && (
              <DropdownMenuItem asChild>
                  <Link href="/order-history">
                      <History className="mr-2 h-4 w-4" />
                      <span>{t('header.orderHistory')}</span>
                  </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href="/dashboard/settings">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t('userNav.settings')}</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={logout}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>{t('userNav.logout')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
