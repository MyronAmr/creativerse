'use server';

import { getOrderById, getUsers } from '@/lib/api';
import type { Order, User } from '@/lib/types';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { OrderProgress } from '@/components/order-progress';
import { OrderTimeline } from '@/components/order-timeline';
import { OrderDetailsClient } from './order-details-client';

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  const orderId = params.id;

  if (!orderId) {
    notFound();
  }

  const [order, users] = await Promise.all([
    getOrderById(orderId),
    getUsers()
  ]).catch((error) => {
    console.error("Failed to fetch order details:", error);
    return [null, []];
  });

  if (!order) {
    return (
        <div className="container py-10 text-center">
            <h1 className="text-2xl font-bold">Order Not Found</h1>
            <p className="text-muted-foreground">Could not fetch details for this order. It may have been deleted or an error occurred.</p>
            <Button asChild variant="link">
                <Link href="/admin/orders">
                    <ArrowLeft className="mr-2 h-4 w-4"/>
                    Back to Orders
                </Link>
            </Button>
        </div>
    );
  }

  const customer = users.find(u => u.email === order.userEmail);

  return (
    <OrderDetailsClient initialOrder={order} customer={customer} />
  );
}
