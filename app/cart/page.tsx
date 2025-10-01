'use client';

import { useCart } from '@/contexts/cart-context';
import { useAuth } from '@/contexts/auth-context';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Trash2, Minus, Plus, Tag, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getCouponByCode } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/contexts/i18n-context';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';

const couponSchema = z.object({
    code: z.string().min(1, { message: "Please enter a coupon code." }),
});

export default function CartPage() {
    const { cartItems, updateQuantity, removeFromCart, itemCount, subtotal, total, appliedCoupon, applyCoupon, removeCoupon } = useCart();
    const { isAuthenticated } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const { t } = useI18n();

    const form = useForm<{ code: string }>({
        resolver: zodResolver(couponSchema),
        defaultValues: { code: "" },
    });

    const handleCheckout = () => {
        if (!isAuthenticated) {
            toast({
                title: t('cart.loginToast.title'),
                description: t('cart.loginToast.description'),
                variant: "destructive"
            });
            router.push('/auth');
        } else {
            router.push('/checkout');
        }
    };

    const handleApplyCoupon = async ({ code }: { code: string }) => {
        const coupon = await getCouponByCode(code.toUpperCase());
        if (coupon && coupon.timesUsed < (coupon.usageLimit ?? Infinity)) {
            applyCoupon(coupon);
            form.reset();
        } else {
            form.setError("code", { type: "manual", message: "Invalid or expired coupon code." });
        }
    };

    if (itemCount === 0) {
        return (
            <div className="container py-20 text-center">
                <h1 className="text-4xl font-bold mb-4">{t('cart.empty.title')}</h1>
                <p className="text-muted-foreground mb-8">{t('cart.empty.subtitle')}</p>
                <Button asChild>
                    <Link href="/products">{t('cart.empty.button')}</Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="container py-12">
            <h1 className="text-3xl font-bold mb-8">{t('cart.title')}</h1>
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                    {cartItems.map(item => (
                        <Card key={item.id} className="flex items-center p-4">
                            <Image src={item.product.image} alt={item.product.name} width={100} height={100} className="rounded-md aspect-square object-cover" />
                            <div className="ms-4 flex-1">
                                <Link href={`/product/${item.product.id}`} className="font-semibold hover:underline">{item.product.name}</Link>
                                <p className="text-sm text-muted-foreground">{item.product.price.toFixed(2)} EGP</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, item.quantity - 1)}><Minus className="h-4 w-4" /></Button>
                                <span className="w-10 text-center">{item.quantity}</span>
                                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, item.quantity + 1)}><Plus className="h-4 w-4" /></Button>
                            </div>
                            <Button variant="ghost" size="icon" className="ms-4" onClick={() => removeFromCart(item.id)}>
                                <Trash2 className="h-5 w-5 text-muted-foreground" />
                            </Button>
                        </Card>
                    ))}
                </div>

                <div className="lg:col-span-1">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t('cart.summary.title')}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between">
                                <span>{t('cart.summary.subtotal')}</span>
                                <span>{subtotal.toFixed(2)} EGP</span>
                            </div>
                            {appliedCoupon && (
                                <div className="flex justify-between text-destructive">
                                    <span>{t('cart.summary.discount')} ({appliedCoupon.code} - {appliedCoupon.discount}%)</span>
                                    <span>-{(subtotal - total).toFixed(2)} EGP</span>
                                </div>
                            )}
                            <Separator />
                            <div className="flex justify-between font-bold text-lg">
                                <span>{t('cart.summary.total')}</span>
                                <span>{total.toFixed(2)} EGP</span>
                            </div>
                            <Separator />
                            {!appliedCoupon ? (
                                <Form {...form}>
                                    <form onSubmit={form.handleSubmit(handleApplyCoupon)} className="flex gap-2">
                                        <FormField
                                            control={form.control}
                                            name="code"
                                            render={({ field }) => (
                                                <FormItem className="flex-1">
                                                    <FormControl>
                                                        <Input placeholder={t('cart.summary.couponPlaceholder')} {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <Button type="submit" variant="secondary" disabled={form.formState.isSubmitting}>{t('cart.summary.applyButton')}</Button>
                                    </form>
                                </Form>
                            ) : (
                                <div className="flex items-center justify-between text-sm text-muted-foreground p-2 bg-secondary rounded-md">
                                    <div className="flex items-center gap-2">
                                        <Tag className="h-4 w-4 text-primary"/>
                                        <span><b>{appliedCoupon.code}</b> {t('cart.summary.couponApplied')}</span>
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={removeCoupon}>
                                        <XCircle className="h-4 w-4" />
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter>
                            <Button className="w-full" size="lg" onClick={handleCheckout}>
                                {t('cart.checkoutButton')}
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    );
}
