
'use client';

import { getOrders, getUsers } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { Order, User } from '@/lib/types';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Eye, RefreshCw } from 'lucide-react';
import { useI18n } from '@/contexts/i18n-context';
import { useEffect, useState, useCallback } from 'react';
import AdminOrdersLoading from './loading';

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
        case 'Order Placed':
            return 'outline';
        default:
            return 'secondary';
    }
};

function getUserName(users: User[], email: string) {
    return users.find(u => u.email === email)?.name || email;
}

export default function OrdersPageContent() {
    const { t } = useI18n();
    const [orders, setOrders] = useState<Order[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        const [ordersData, usersData] = await Promise.all([getOrders(), getUsers()]);
        setOrders(ordersData);
        setUsers(usersData);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    if (isLoading) {
        return <AdminOrdersLoading />;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">{t('admin.orders.title')}</h1>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>{t('admin.orders.cardTitle')}</CardTitle>
                        <CardDescription>{t('admin.orders.cardDescription')}</CardDescription>
                    </div>
                    <Button variant="outline" size="icon" onClick={fetchData} disabled={isLoading}>
                        <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                        <span className="sr-only">Refresh</span>
                    </Button>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('admin.orders.table.orderId')}</TableHead>
                                <TableHead>{t('admin.orders.table.customer')}</TableHead>
                                <TableHead>{t('admin.orders.table.status')}</TableHead>
                                <TableHead>{t('admin.orders.table.items')}</TableHead>
                                <TableHead>{t('admin.orders.table.date')}</TableHead>
                                <TableHead className="text-right">{t('admin.orders.table.total')}</TableHead>
                                <TableHead className="text-right">{t('admin.orders.table.actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orders.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">
                                        {t('admin.orders.table.noOrders')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                orders.map(order => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium">#{order.id.slice(-6)}</TableCell>
                                        <TableCell>{getUserName(users, order.userEmail)}</TableCell>
                                        <TableCell>
                                            <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>
                                        </TableCell>
                                        <TableCell>{order.items.reduce((acc, item) => acc + item.quantity, 0)}</TableCell>
                                        <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                                        <TableCell className="text-right">{order.total.toFixed(2)} EGP</TableCell>
                                        <TableCell className="text-right">
                                            <Button asChild variant="ghost" size="icon">
                                                <Link href={`/admin/orders/${order.id}`}>
                                                    <Eye className="h-4 w-4" />
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
