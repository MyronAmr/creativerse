
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MessageSquare, Mail } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/contexts/i18n-context';

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="0"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16.75 13.96c.25.13.41.2.46.3.05.1.03.48-.18.93-.21.45-.93.9-1.35.9-.41 0-1.02-.2-2.13-.76s-2.05-1.25-2.9-2.82c-.12-.22-.24-.45-.24-.45s-.12-.22-.36-.67c-.24-.45-.48-.9-.48-1.35s.24-.9.36-1.02c.12-.12.25-.13.36-.13s.24 0 .36.02c.12.02.13.02.24.25s.36.9.36.9.12.22.06.45c-.06.22-.06.22 0 .45s.24.45.42.63c.18.18.93.93 1.05.99.12.06.24.06.36-.06.12-.12.12-.25.12-.25s.24-.25.36-.37c.12-.12.25-.22.48-.1.24.13.73.35.85.41s.25.13.25.26-.05.25-.05.25zM12 2a10 10 0 1 0 10 10 10 10 0 0 0-10-10zm0 18.2a8.2 8.2 0 1 1 8.2-8.2 8.2 8.2 0 0 1-8.2 8.2z" />
    </svg>
  );

export default function ContactPage() {
  const { t } = useI18n();

  const openLiveChat = () => {
    (window as any).Tawk_API?.maximize();
  };

  return (
    <div className="container flex items-center justify-center py-12">
      <Card className="w-full max-w-lg text-center">
        <CardHeader>
          <CardTitle className="text-3xl">{t('contact.title')}</CardTitle>
          <CardDescription>
            {t('contact.subtitle')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          
          <Card className="text-left p-4 hover:bg-muted transition-colors">
            <Link href="https://wa.me/201067661848" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4">
               <div className="bg-green-500 p-3 rounded-full text-white">
                <WhatsAppIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold">{t('contact.whatsapp.title')}</h3>
                <p className="text-sm text-muted-foreground">+20 106 766 1848</p>
              </div>
            </Link>
          </Card>

          <Card className="text-left p-4 hover:bg-muted transition-colors">
             <Link href="mailto:wholenewamr@gmail.com" className="flex items-center gap-4">
                <div className="bg-blue-500 p-3 rounded-full text-white">
                    <Mail className="h-6 w-6" />
                </div>
              <div>
                <h3 className="font-semibold">{t('contact.email.title')}</h3>
                <p className="text-sm text-muted-foreground">wholenewamr@gmail.com</p>
              </div>
            </Link>
          </Card>
          
          <Card className="text-left p-4 hover:bg-muted transition-colors">
            <button onClick={openLiveChat} className="flex items-center gap-4 w-full text-left">
              <div className="bg-primary p-3 rounded-full text-primary-foreground">
                <MessageSquare className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-semibold">{t('contact.chat.title')}</h3>
                <p className="text-sm text-muted-foreground">{t('contact.chat.subtitle')}</p>
              </div>
            </button>
          </Card>

        </CardContent>
      </Card>
    </div>
  );
}
