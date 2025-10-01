'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useI18n } from "@/contexts/i18n-context";

export default function AdminChatPage() {
    const { t } = useI18n();

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">{t('admin.chat.title')}</h1>
            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.chat.cardTitle')}</CardTitle>
                    <CardDescription>
                        {t('admin.chat.cardDescription')}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p>{t('admin.chat.intro')}</p>
                    <p className="mt-4">{t('admin.chat.config.title')}</p>
                    <ul className="list-disc pl-6 mt-2 space-y-1">
                        <li>{t('admin.chat.config.item1')}</li>
                        <li>{t('admin.chat.config.item2')}</li>
                        <li>{t('admin.chat.config.item3')}</li>
                    </ul>
                    <p className="mt-4 text-sm text-muted-foreground">
                        {t('admin.chat.footer')}
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
