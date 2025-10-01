'use client';

import { getProducts, getOrders, getUsers, getCoupons } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowUpRight, Box, ShoppingCart, Users, Ticket } from 'lucide-react';
import type { Order, Product, User, Coupon } from '@/lib/types';
import { useI18n } from '@/contexts/i18n-context';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function getStatusBadgeVariant(status: Order['status']) {
    switch (status) {
        case 'Completed':
        case 'Delivered':
            return 'default';
        case 'Processing':
        case 'Preparing':
        case 'Paid':
            return 'secondary';
        case 'Cancelled':
        case 'Refunded':
            return 'destructive';
        case 'Pending Payment':
            return 'outline';
        default:
            return 'secondary';
    }
};

export default function AdminDashboardContent() {
  const { t } = useI18n();
  const [data, setData] = useState<{
    products: Product[],
    orders: Order[],
    users: User[],
    coupons: Coupon[],
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
        const [products, orders, users, coupons] = await Promise.all([
            getProducts(),
            getOrders(),
            getUsers(),
            getCoupons(),
        ]);
        setData({ products, orders, users, coupons });
        setIsLoading(false);
    }
    fetchData();
  }, []);

  if (isLoading || !data) {
    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold">{t('admin.dashboard.title')}</h1>
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {Array.from({length: 4}).map((_, i) => (
                    <Card key={i}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <Skeleton className="h-5 w-32" />
                            <Skeleton className="h-4 w-4" />
                        </CardHeader>
                        <CardContent><Skeleton className="h-8 w-16" /></CardContent>
                    </Card>
                ))}
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-48" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    )
  }

  const { products, orders, users, coupons } = data;
  const recentOrders = orders.slice(0, 5);

  const stats = [
    { title: t('admin.dashboard.stats.totalProducts'), value: products.length, icon: Box },
    { title: t('admin.dashboard.stats.totalOrders'), value: orders.length, icon: ShoppingCart },
    { title: t('admin.dashboard.stats.totalCustomers'), value: users.filter(u => u.role === 'customer').length, icon: Users },
    { title: t('admin.dashboard.stats.totalCoupons'), value: coupons.length, icon: Ticket },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">{t('admin.dashboard.title')}</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map(stat => (
          <Card key={stat.title} className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center">
            <div className="grid gap-2">
                <CardTitle>{t('admin.dashboard.recentOrders.title')}</CardTitle>
            </div>
            <Button asChild size="sm" className="ml-auto gap-1">
                <Link href="/admin/orders">
                    {t('admin.dashboard.recentOrders.viewAll')}
                    <ArrowUpRight className="h-4 w-4" />
                </Link>
            </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('admin.dashboard.recentOrders.customer')}</TableHead>
                <TableHead>{t('admin.dashboard.recentOrders.status')}</TableHead>
                <TableHead>{t('admin.dashboard.recentOrders.total')}</TableHead>
                <TableHead>{t('admin.dashboard.recentOrders.date')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOrders.map(order => (
                <TableRow key={order.id}>
                  <TableCell>
                    <div className="font-medium">{users.find(u => u.email === order.userEmail)?.name || order.userEmail}</div>
                    <div className="hidden text-sm text-muted-foreground md:inline">{order.userEmail}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
                  </TableCell>
                  <TableCell>{order.total.toFixed(2)} EGP</TableCell>
                  <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
