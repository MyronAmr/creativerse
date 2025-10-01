'use client';

import { getOrderById } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import { useEffect, useState, useCallback } from 'react';
import type { Order } from '@/lib/types';
import { notFound, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Download, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { OrderProgress } from '@/components/order-progress';
import { OrderTimeline } from '@/components/order-timeline';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/contexts/i18n-context';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';


function isUrl(str: string | undefined): str is string {
    if (!str) return false;
    try {
        new URL(str);
        return true;
    } catch (_) {
        return false;
    }
}


export function OrderDetailsClient({ orderId }: { orderId: string }) {
    const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
    const router = useRouter();
    const [order, setOrder] = useState<Order | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const { t } = useI18n();
    const { toast } = useToast();

    const fetchOrder = useCallback(async () => {
        if (!user || !orderId) return;
        setIsRefreshing(true);
        try {
            const fetchedOrder = await getOrderById(orderId);
            
            if (!fetchedOrder || fetchedOrder.userEmail !== user.email) {
                notFound();
                return;
            }
            setOrder(fetchedOrder);
        } catch (error) {
            console.error("Failed to fetch order", error);
            toast({ title: "Error", description: "Could not fetch latest order details.", variant: "destructive" });
        } finally {
            setIsRefreshing(false);
        }
    }, [orderId, user, toast]);

    useEffect(() => {
        if (isAuthLoading) return;
        if (!isAuthenticated) {
            router.push('/auth');
            return;
        }

        const initialFetch = async () => {
            setIsLoading(true);
            await fetchOrder();
            setIsLoading(false);
        }

        if (user) {
            initialFetch();
        }
    }, [isAuthLoading, isAuthenticated, user, router, fetchOrder]);
    
    useEffect(() => {
        if (!orderId) return;

        const channel = supabase
            .channel(`order-updates-${orderId}`)
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'orders',
                    filter: `id=eq.${orderId}`
                },
                (payload) => {
                    const updatedOrder = payload.new as Order;
                     setOrder(prevOrder => {
                        if (prevOrder && prevOrder.status !== updatedOrder.status) {
                            toast({
                                title: "Order Status Updated",
                                description: `Your order status is now: ${updatedOrder.status}`
                            });
                        }
                        return { ...prevOrder, ...updatedOrder };
                    });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [orderId, toast]);

    if (isLoading || isAuthLoading || !order) {
        return (
            <div className="space-y-6 max-w-4xl mx-auto py-12 px-4">
                <Skeleton className="h-6 w-48" />
                <div className="flex justify-between items-start">
                    <div>
                        <Skeleton className="h-10 w-64 mb-2" />
                        <Skeleton className="h-5 w-80" />
                    </div>
                </div>
                <Skeleton className="h-24 w-full" />
                <div className="grid md:grid-cols-3 gap-8">
                    <div className="md:col-span-2 space-y-6">
                        <Card>
                            <CardHeader><CardTitle><Skeleton className="h-8 w-40" /></CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                            </CardContent>
                        </Card>
                    </div>
                    <div className="space-y-6">
                         <Card>
                            <CardHeader><CardTitle><Skeleton className="h-8 w-32" /></CardTitle></CardHeader>
                            <CardContent className="space-y-2">
                                <Skeleton className="h-5 w-full" />
                                <Skeleton className="h-5 w-full" />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        )
    }

    const canAccessContent = order.status === 'Completed' || order.status === 'Delivered';

    return (
        <div className="space-y-6 max-w-4xl mx-auto py-12 px-4">
            <Link href="/order-history" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-4 w-4"/>
                {t('orderDetails.backButton')}
            </Link>
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold">{t('orderDetails.title')} #{order.id.slice(-6)}</h1>
                    <p className="text-muted-foreground">
                        {t('orderDetails.placedOn')} {new Date(order.createdAt).toLocaleString()}
                    </p>
                </div>
                <Button variant="outline" size="icon" onClick={fetchOrder} disabled={isRefreshing}>
                    <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span className="sr-only">Refresh</span>
                </Button>
            </div>
            
            <OrderProgress currentStatus={order.status} />

            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader><CardTitle>{t('orderDetails.itemsTitle')}</CardTitle></CardHeader>
                        <CardContent>
                        <ul className="space-y-4">
                            {order.items.map(item => (
                            <li key={item.productId} className="flex justify-between items-start gap-4">
                                <div className="flex items-center gap-4">
                                    <div className="flex-1">
                                        <p className="font-semibold">{item.name} (x{item.quantity})</p>
                                        <p className="text-sm text-muted-foreground">{t('orderDetails.price')}: {item.price.toFixed(2)} EGP</p>
                                        
                                        {item.digitalContent && canAccessContent && !isUrl(item.digitalContent) && (
                                            <div className="mt-2 text-base">
                                                <p className="font-medium text-lg">{t('orderDetails.contentLabel')}</p>
                                                <p className="font-mono bg-muted p-3 rounded-md text-base break-all">{item.digitalContent}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex-shrink-0">
                                    {item.digitalContent && canAccessContent && isUrl(item.digitalContent) ? (
                                        <Button asChild size="sm">
                                            <a href={item.digitalContent} download target="_blank" rel="noopener noreferrer">
                                                <Download className="me-2 h-4 w-4" />
                                                {t('orderDetails.downloadButton')}
                                            </a>
                                        </Button>
                                    ) : item.digitalContent && canAccessContent ? (
                                        null // Content is displayed inline, so no button needed
                                    ) : (
                                        <Button size="sm" disabled>
                                            <Download className="me-2 h-4 w-4" />
                                            {canAccessContent ? t('orderDetails.notAvailable') : t('orderDetails.availableOnCompletion')}
                                        </Button>
                                    )}
                                </div>
                            </li>
                            ))}
                        </ul>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle>{t('orderDetails.historyTitle')}</CardTitle></CardHeader>
                        <CardContent>
                            <OrderTimeline history={order.statusHistory || []} />
                        </CardContent>
                    </Card>
                </div>
                <div className="space-y-6">
                    <Card>
                        <CardHeader><CardTitle>{t('orderDetails.summaryTitle')}</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{t('orderDetails.paymentMethod')}</span>
                                <span>{order.paymentMethod}</span>
                            </div>
                            <Separator />
                            <div className="flex justify-between font-semibold">
                                <span>{t('orderDetails.total')}</span>
                                <span>{order.total.toFixed(2)} EGP</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
