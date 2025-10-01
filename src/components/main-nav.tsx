'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { HTMLAttributes } from 'react';
import { Button } from './ui/button';
import { Menu } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Logo } from './icons';
import { useAuth } from '@/contexts/auth-context';
import { useI18n } from '@/contexts/i18n-context';

type Route = {
    href: string;
    labelKey: keyof (typeof import('@/locales/en.json'))['header'];
    roles?: ('customer' | 'admin' | 'owner')[];
    hideWhenAuthenticated?: boolean;
};

const baseRoutes: Route[] = [
    { href: '/', labelKey: 'home' },
    { href: '/products', labelKey: 'products' },
    { href: '/order-history', labelKey: 'orderHistory', roles: ['customer'] },
    { href: '/contact', labelKey: 'contact' },
    { href: '/admin', labelKey: 'adminPanel', roles: ['admin', 'owner'] },
];


function getFilteredRoutes(user: {role: 'admin' | 'customer' | 'owner'} | null) {
    if (!user) {
        return baseRoutes.filter(route => !route.roles);
    }
    return baseRoutes.filter(route => {
        if (!route.roles) return true;
        return route.roles.includes(user.role);
    });
}

export function MainNav({ className, ...props }: HTMLAttributes<HTMLElement>) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t } = useI18n();
  const routes = getFilteredRoutes(user);

  return (
    <nav className={cn('flex items-center flex-wrap', className)} {...props}>
      {routes.map(route => (
        <Link
          key={route.href}
          href={route.href}
          className={cn(
            'text-sm font-medium transition-colors hover:text-primary mx-2',
            pathname === route.href ? 'text-primary' : 'text-muted-foreground'
          )}
        >
          {t(`header.${route.labelKey}`)}
        </Link>
      ))}
    </nav>
  );
}

export function MobileNav() {
    const [open, setOpen] = React.useState(false);
    const pathname = usePathname();
    const { user } = useAuth();
    const { t } = useI18n();
    const routes = getFilteredRoutes(user);

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    className="px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
                >
                    <Menu className="h-5 w-5" />
                    <span className="sr-only">Toggle Menu</span>
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="pr-0">
                <SheetHeader className='p-6 text-left'>
                     <Link href="/" className="flex items-center space-x-2">
                        <Logo className="h-6 w-6 text-primary" />
                        <span className="font-bold">Creativerse Store</span>
                    </Link>
                    <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                </SheetHeader>
                <div className="my-4 h-[calc(100vh-8rem)] pb-10 pl-6">
                    <nav className="flex flex-col space-y-3">
                    {routes.map(route => (
                        <Link
                            key={route.href}
                            href={route.href}
                            onClick={() => setOpen(false)}
                            className={cn(
                                'text-muted-foreground transition-colors hover:text-primary',
                                pathname === route.href && 'text-primary'
                            )}
                        >
                            {t(`header.${route.labelKey}`)}
                        </Link>
                    ))}
                    </nav>
                </div>
            </SheetContent>
        </Sheet>
    )
}
