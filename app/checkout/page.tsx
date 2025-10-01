'use client';

import { useCart } from '@/contexts/cart-context';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { createOrder, uploadPaymentScreenshot } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { CreditCard, Loader2, Upload, ExternalLink } from 'lucide-react';
import Image from 'next/image';
import { useI18n } from '@/contexts/i18n-context';

const manualPaymentSchema = z.object({
    transactionId: z.string().min(1, 'Transaction ID is required'),
    transactionScreenshot: z.string().optional(),
});

type PaymentMethod = 'Credit Card' | 'PayPal' | 'Vodafone Cash' | 'Instapay';
const VODAFONE_CASH_FEE = 5;

// This is the main component for the checkout page.
export default function CheckoutPage() {
    const { cartItems, subtotal, total, appliedCoupon, clearCart } = useCart();
    const { user, isAuthenticated } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const { t } = useI18n();
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<PaymentMethod>('Credit Card');
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!isAuthenticated) {
            router.push('/auth');
        }
        if (cartItems.length === 0 && !isCheckingOut) {
            router.push('/products');
        }
    }, [isAuthenticated, cartItems, router, isCheckingOut]);

    const discount = appliedCoupon ? (subtotal * appliedCoupon.discount) / 100 : 0;
    const finalTotalEGP = (activeTab === 'Vodafone Cash' ? total + VODAFONE_CASH_FEE : total) || 0;
    
    // Hardcoded for demo purposes
    const EGP_TO_USD_RATE = 0.021; 
    const finalTotalUSD = (finalTotalEGP * EGP_TO_USD_RATE).toFixed(2);
    
    const manualForm = useForm<z.infer<typeof manualPaymentSchema>>({ 
        resolver: zodResolver(manualPaymentSchema),
        defaultValues: {
            transactionId: '',
            transactionScreenshot: undefined,
        }
    });
    
    const handlePlaceOrder = useCallback(async (paymentData: any) => {
        if (!user) return;
        setIsLoading(true);
        setIsCheckingOut(true);

        try {
            const orderPayload = {
                userEmail: user.email,
                items: cartItems,
                total: finalTotalEGP,
                paymentMethod: activeTab,
                couponCode: appliedCoupon?.code,
                ...paymentData,
            };
            const order = await createOrder(orderPayload);
            
            toast({
                title: t('checkout.toast.success.title'),
                description: t('checkout.toast.success.description'),
            });
            clearCart();
            router.push(`/checkout/success/${order.id}`); 
        } catch (error: any) {
             toast({
                title: t('admin.common.error'),
                description: error.message || t('checkout.toast.error.description'),
                variant: 'destructive',
            });
            setIsLoading(false);
            setIsCheckingOut(false);
        }
    }, [user, cartItems, finalTotalEGP, activeTab, appliedCoupon, clearCart, router, t, toast]);

    const handleScreenshotUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;
        setIsLoading(true);

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = async () => {
            const base64data = reader.result as string;
            setScreenshotPreview(base64data);
             try {
                const { publicUrl } = await uploadPaymentScreenshot(base64data, user.id, file.name, file.type);
                manualForm.setValue('transactionScreenshot', publicUrl);
                toast({ title: "Screenshot Uploaded", description: "Your payment proof has been attached." });
             } catch (error) {
                 toast({ title: "Upload Failed", description: "Could not upload screenshot. Please try again.", variant: 'destructive' });
                 setScreenshotPreview(null);
             } finally {
                setIsLoading(false);
             }
        };
    };
    
    if (!user) return null;

    const renderManualPaymentForm = (numberOrId: string, title: string) => (
         <Card>
            <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
            <CardContent>
                <Form {...manualForm}>
                    <form onSubmit={manualForm.handleSubmit(handlePlaceOrder)} className="space-y-4">
                        <p className="mb-4">{t('checkout.manualPayment.instruction')} <strong>{numberOrId}</strong> {t('checkout.manualPayment.instruction2')}</p>
                        
                        <FormField control={manualForm.control} name="transactionId" render={({ field }) => (
                            <FormItem><FormLabel>{t('checkout.manualPayment.transactionIdLabel')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />

                        <FormField control={manualForm.control} name="transactionScreenshot" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('checkout.manualPayment.screenshotLabel')}</FormLabel>
                                <div className="flex items-center gap-4">
                                     {screenshotPreview && <Image src={screenshotPreview} alt={t('checkout.manualPayment.screenshotPreviewAlt')} width={80} height={80} className="rounded-md object-cover aspect-square" />}
                                     <div className="flex-1 space-y-2">
                                        <FormControl>
                                            <div>
                                                <Input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleScreenshotUpload} />
                                                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isLoading}>
                                                    { isLoading ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Upload className="me-2 h-4 w-4" />}
                                                    {t('checkout.manualPayment.uploadButton')}
                                                </Button>
                                            </div>
                                        </FormControl>
                                         <FormMessage />
                                     </div>
                                 </div>
                            </FormItem>
                        )}/>
                        
                        <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? <Loader2 className="me-2 h-4 w-4 animate-spin"/> : null}
                            {isLoading ? t('checkout.placingOrder') : t('checkout.manualPayment.confirmButton')}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );

    const payPalLink = `https://paypal.me/amrgaberr/${finalTotalUSD}`;

    return (
        <div className="container py-12">
            <h1 className="text-3xl font-bold mb-8">{t('checkout.title')}</h1>
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as PaymentMethod)} className="w-full">
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="Credit Card">{t('checkout.tabs.creditCard')}</TabsTrigger>
                            <TabsTrigger value="PayPal">{t('checkout.tabs.paypal')}</TabsTrigger>
                            <TabsTrigger value="Vodafone Cash">{t('checkout.tabs.digitalWallet')}</TabsTrigger>
                            <TabsTrigger value="Instapay">{t('checkout.tabs.instapay')}</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="Credit Card">
                             <Card>
                                <CardHeader>
                                    <CardTitle>{t('checkout.creditCard.title')}</CardTitle>
                                </CardHeader>
                                <CardContent className="text-center h-48 flex items-center justify-center">
                                   <p className="text-muted-foreground">Credit Card payment option is coming soon.</p>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="PayPal">
                            <Card>
                                <CardHeader><CardTitle>{t('checkout.paypal.title')}</CardTitle></CardHeader>
                                <CardContent className="text-center space-y-4 min-h-[200px] flex flex-col items-center justify-center">
                                    <p className="text-muted-foreground">
                                        To complete your purchase, please click the button below to pay via PayPal. After payment, come back and enter your PayPal transaction ID to confirm your order.
                                    </p>
                                     <Button asChild size="lg">
                                        <a href={payPalLink} target="_blank" rel="noopener noreferrer">
                                            Pay ${finalTotalUSD} USD with PayPal <ExternalLink className="ms-2 h-4 w-4" />
                                        </a>
                                    </Button>
                                    <div className="w-full pt-4">
                                        {renderManualPaymentForm("amrgaberr", "Confirm Your PayPal Payment")}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="Vodafone Cash">
                        {renderManualPaymentForm("01067661848", t('checkout.digitalWallet.title'))}
                        </TabsContent>
                        
                        <TabsContent value="Instapay">
                            {renderManualPaymentForm("amr-ahmed-gaber@instapay or 01018501465", t('checkout.instapay.title'))}
                        </TabsContent>
                    </Tabs>
                </div>

                <div className="lg:col-span-1">
                    <Card>
                        <CardHeader><CardTitle>{t('checkout.summary.title')}</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                            {cartItems.map(item => (
                                <div key={item.id} className="flex justify-between items-center text-sm">
                                    <div className="flex items-center gap-2">
                                        <Image src={item.product.image} alt={item.product.name} width={40} height={40} className="rounded" />
                                        <span>{item.product.name} x {item.quantity}</span>
                                    </div>
                                    <span>{(item.quantity * (item.product.salePrice ?? item.product.price)).toFixed(2)} EGP</span>
                                </div>
                            ))}
                            <Separator />
                            <div className="flex justify-between text-sm">
                                <span>{t('cart.summary.subtotal')}</span>
                                <span>{subtotal.toFixed(2)} EGP</span>
                            </div>
                            {appliedCoupon && (
                                <div className="flex justify-between text-sm text-destructive">
                                    <span>{t('checkout.summary.discount')} ({appliedCoupon.discount}%)</span>
                                    <span>-{discount.toFixed(2)} EGP</span>
                                </div>
                            )}
                            {activeTab === 'Vodafone Cash' && (
                                <div className="flex justify-between text-sm">
                                    <span>{t('checkout.summary.fee')}</span>
                                    <span>{VODAFONE_CASH_FEE.toFixed(2)} EGP</span>
                                </div>
                            )}
                            <Separator />
                            <div className="flex justify-between font-bold text-lg">
                                <span>{t('checkout.summary.total')}</span>
                                <span>{finalTotalEGP.toFixed(2)} EGP</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
