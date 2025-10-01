'use client';

import { updateOrderStatus, updateOrderItemContent } from '@/lib/api';
import { useState } from 'react';
import type { Order, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Loader2, CheckCircle, Pencil, ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { OrderProgress } from '@/components/order-progress';
import { OrderTimeline } from '@/components/order-timeline';


export function OrderDetailsClient({ initialOrder, customer }: { initialOrder: Order, customer?: User }) {
  const [order, setOrder] = useState<Order>(initialOrder);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editingItem, setEditingItem] = useState<{orderId: string, productId: string, currentContent?: string} | null>(null);
  const [newContent, setNewContent] = useState('');
  const { toast } = useToast();

  const handleStatusChange = async (newStatus: Order['status']) => {
    if (!order) return;
    setIsUpdating(true);
    try {
      const updatedOrder = await updateOrderStatus(order.id, newStatus);
      setOrder(updatedOrder);
      toast({ title: 'Status Updated', description: `Order status changed to ${newStatus}.` });
      return updatedOrder;
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update status.', variant: 'destructive' });
      return null;
    } finally {
      setIsUpdating(false);
    }
  };
  
  const handleVerifyPayment = async () => {
    if(order && order.status === 'Pending Payment') {
        await handleStatusChange('Paid');
    }
  }

  const handleItemContentUpdate = async () => {
    if (!editingItem) return;
    setIsUpdating(true);
    try {
      const updatedOrder = await updateOrderItemContent(editingItem.orderId, editingItem.productId, newContent);
      setOrder(updatedOrder);
      toast({ title: 'Content Updated', description: 'Digital content for the item has been updated.' });
      setEditingItem(null);
      setNewContent('');
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update content.', variant: 'destructive' });
    } finally {
      setIsUpdating(false);
    }
  }
  
  const orderStatuses: Order['status'][] = ['Pending Payment', 'Paid', 'Preparing', 'Delivered', 'Completed', 'Cancelled', 'Refunded'];

  return (
    <div className="space-y-6">
        <Link href="/admin/orders" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4"/>
            Back to Orders
        </Link>
      <div className="flex justify-between items-start">
        <div>
            <h1 className="text-3xl font-bold">Order #{order.id.slice(-6)}</h1>
            <p className="text-muted-foreground">
                Placed on {new Date(order.createdAt).toLocaleString()} by {customer?.name || order.userEmail}
            </p>
        </div>
        <div className="flex items-center gap-2">
           {order.status === 'Pending Payment' && (
             <Button onClick={handleVerifyPayment} disabled={isUpdating}>
               {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
               <CheckCircle className="mr-2 h-4 w-4"/>
               Verify Payment
             </Button>
           )}
           <Select onValueChange={(value) => handleStatusChange(value as Order['status'])} defaultValue={order.status} disabled={isUpdating}>
             <SelectTrigger className="w-[180px]">
               <SelectValue placeholder="Change status" />
             </SelectTrigger>
             <SelectContent>
                {orderStatuses.map(status => (
                    <SelectItem key={status} value={status}>{status}</SelectItem>
                ))}
             </SelectContent>
           </Select>
        </div>
      </div>
      
      <OrderProgress currentStatus={order.status} />

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
            <Card>
                <CardHeader><CardTitle>Order Items</CardTitle></CardHeader>
                <CardContent>
                <ul className="space-y-4">
                    {order.items.map(item => (
                    <li key={item.productId} className="flex items-center gap-4">
                        <div className="flex-1">
                            <p className="font-semibold">{item.name} (x{item.quantity})</p>
                            <p className="text-sm text-muted-foreground">Price: {item.price.toFixed(2)} EGP</p>
                            <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                                Digital Content: 
                                <span className="font-mono bg-muted px-2 py-1 rounded-md">{item.digitalContent || 'Not set'}</span>
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-6 w-6"
                                    onClick={() => {
                                        setEditingItem({orderId: order.id, productId: item.productId, currentContent: item.digitalContent});
                                        setNewContent(item.digitalContent || '');
                                    }}
                                >
                                    <Pencil className="h-3 w-3" />
                                </Button>
                            </div>
                        </div>
                        <p className="font-semibold">{(item.price * item.quantity).toFixed(2)} EGP</p>
                    </li>
                    ))}
                </ul>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Order History</CardTitle></CardHeader>
                <CardContent>
                    <OrderTimeline history={order.statusHistory || []} />
                </CardContent>
            </Card>
        </div>
        <div className="space-y-6">
            <Card>
                <CardHeader><CardTitle>Customer</CardTitle></CardHeader>
                <CardContent>
                    <p className="font-semibold">{customer?.name}</p>
                    <p className="text-sm text-muted-foreground">{customer?.email}</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Payment Summary</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Payment Method</span>
                        <span>{order.paymentMethod}</span>
                    </div>
                     {order.transactionId && (
                         <div className="flex justify-between">
                            <span className="text-muted-foreground">Transaction ID</span>
                            <span className="font-mono text-xs">{order.transactionId}</span>
                         </div>
                     )}
                     {order.transactionScreenshot && (
                         <div className="flex justify-between">
                            <span className="text-muted-foreground">Screenshot</span>
                            <Button variant="link" size="sm" asChild className="p-0 h-auto">
                               <a href={order.transactionScreenshot} target="_blank" rel="noopener noreferrer">
                                   View Screenshot <ExternalLink className="ms-2 h-3 w-3" />
                                </a>
                            </Button>
                         </div>
                     )}
                     <Separator />
                     <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>{order.total.toFixed(2)} EGP</span>
                     </div>
                </CardContent>
            </Card>
        </div>
      </div>

       <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Digital Content</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <label htmlFor="digital-content-input" className="text-sm font-medium">Content/Message</label>
            <Input 
                id="digital-content-input"
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Enter download link, key, or message"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>Cancel</Button>
            <Button onClick={handleItemContentUpdate} disabled={isUpdating}>
                {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                Save Content
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
