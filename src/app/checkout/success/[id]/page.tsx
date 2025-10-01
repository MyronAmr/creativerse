'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/contexts/i18n-context";
import { use } from 'react';

export default function OrderSuccessPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: orderId } = use(params);
    const { t } = useI18n();

    return (
         <div className="container flex items-center justify-center py-20">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="mx-auto bg-green-100 dark:bg-green-900 rounded-full p-3 w-fit">
                        <CheckCircle className="h-12 w-12 text-green-500 dark:text-green-400" />
                    </div>
                    <CardTitle className="text-3xl mt-4">{t('checkout.success.title')}</CardTitle>
                    <CardDescription>{t('checkout.success.subtitle')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground">
                        {t('checkout.success.orderIdText')} <span className="font-mono text-foreground bg-muted px-2 py-1 rounded-md">#{orderId?.slice(-6)}</span>.
                    </p>
                    <p>{t('checkout.success.trackMessage')}</p>
                    <div className="flex justify-center gap-4 pt-4">
                         <Button asChild>
                            <Link href="/order-history">
                                {t('checkout.success.historyButton')}
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/products">
                                {t('checkout.success.continueButton')}
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
