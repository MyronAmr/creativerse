'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function OrderSuccessPage() {
    const params = useParams();
    const orderId = Array.isArray(params.id) ? params.id[0] : params.id;

    return (
        <div className="container flex items-center justify-center py-20">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="mx-auto bg-green-100 dark:bg-green-900 rounded-full p-3 w-fit">
                        <CheckCircle className="h-12 w-12 text-green-500 dark:text-green-400" />
                    </div>
                    <CardTitle className="text-3xl mt-4">Order Placed Successfully!</CardTitle>
                    <CardDescription>Thank you for your purchase. Your order is being processed.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground">
                        Your Order ID is <span className="font-mono text-foreground bg-muted px-2 py-1 rounded-md">#{orderId?.slice(-6)}</span>.
                    </p>
                    <p>You can track the status of your order in your order history.</p>
                    <div className="flex justify-center gap-4 pt-4">
                         <Button asChild>
                            <Link href={`/order-history/${orderId}`}>
                                View Order Details
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/products">
                                Continue Shopping
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
