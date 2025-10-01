
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Logo } from '@/components/icons';
import {
  LayoutDashboard,
  Box,
  ShoppingCart,
  Ticket,
  Users,
  MessageSquare,
  Settings,
  Shield,
  PieChart,
} from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { UserNav } from '@/components/user-nav';
import { useI18n } from '@/contexts/i18n-context';

const menuItems = [
  { href: '/admin', labelKey: 'dashboard', icon: LayoutDashboard, roles: ['admin', 'owner'] },
  { href: '/admin/products', labelKey: 'products', icon: Box, roles: ['admin', 'owner'] },
  { href: '/admin/orders', labelKey: 'orders', icon: ShoppingCart, roles: ['admin', 'owner'] },
  { href: '/admin/analytics', labelKey: 'analytics', icon: PieChart, roles: ['owner'], analytics: true },
  { href: '/admin/coupons', labelKey: 'coupons', icon: Ticket, roles: ['admin', 'owner'] },
  { href: '/admin/users', labelKey: 'users', icon: Users, roles: ['admin', 'owner'] },
  { href: '/admin/chat', labelKey: 'chat', icon: MessageSquare, roles: ['admin', 'owner'] },
  { href: '/admin/settings', labelKey: 'settings', icon: Settings, roles: ['admin', 'owner'] },
  { href: '/admin/owner', labelKey: 'ownerPanel', icon: Shield, roles: ['owner'] },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t, language } = useI18n();

  if (user?.role !== 'admin' && user?.role !== 'owner') {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <p>{t('admin.noAccess')}</p>
      </div>
    );
  }

  const availableMenuItems = menuItems.filter(item => {
    if (item.analytics) {
      return user?.role === 'owner' || user?.canViewAnalytics;
    }
    return user?.role && item.roles.includes(user.role);
  });

  return (
    <SidebarProvider>
      <Sidebar side={language === 'ar' ? 'right' : 'left'}>
        <SidebarHeader className="border-b">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Logo className="h-6 w-6 text-primary" />
            <span className="group-data-[collapsible=icon]:hidden">Creativerse Store</span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {availableMenuItems.map(item => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.href}
                  tooltip={{ children: t(`admin.sidebar.${item.labelKey}`), side: language === 'ar' ? 'left' : 'right' }}
                >
                  <Link href={item.href}>
                    <item.icon className="transition-transform duration-200 group-hover/menu-item:scale-110" />
                    <span>{t(`admin.sidebar.${item.labelKey}`)}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <SidebarTrigger className="sm:hidden" />
            <div className="relative ms-auto flex-1 md:grow-0" />
            <UserNav />
        </header>
        <main className="flex flex-1 flex-col p-4 sm:px-6 sm:py-0 animate-fade-in-up">
            {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
