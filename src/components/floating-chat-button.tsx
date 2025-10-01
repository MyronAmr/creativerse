
"use client";

import { useState, useEffect } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { createAdminNotification } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useI18n } from '@/contexts/i18n-context';

export function FloatingChatButton() {
    const { user } = useAuth();
    const { t } = useI18n();
    const [isMounted, setIsMounted] = useState(false);
    const [isWindowOpen, setIsWindowOpen] = useState(false);

    useEffect(() => {
        setIsMounted(true);

        const onTawkLoad = () => {
            const TawkAPI = (window as any).Tawk_API;
            if (!TawkAPI) return;

            TawkAPI.onChatStarted = async () => {
                const hasStartedChatBefore = sessionStorage.getItem('tawk_chat_started');
                if (!hasStartedChatBefore) {
                    console.log("First-time chat started. Notifying admins.");
                    await createAdminNotification({
                        title: 'New Live Chat',
                        description: 'A new user has started a chat session.',
                    });
                    sessionStorage.setItem('tawk_chat_started', 'true');
                }
            };

            TawkAPI.onChatWindowOpen = () => setIsWindowOpen(true);
            TawkAPI.onChatWindowClose = () => setIsWindowOpen(false);
        };

        if ((window as any).Tawk_API?.getStatus?.()) {
            onTawkLoad();
        } else {
            window.addEventListener('tawkLoad', onTawkLoad);
        }

        return () => {
            window.removeEventListener('tawkLoad', onTawkLoad);
            const TawkAPI = (window as any).Tawk_API;
            if (TawkAPI) {
              TawkAPI.onChatStarted = undefined;
              TawkAPI.onChatWindowOpen = undefined;
              TawkAPI.onChatWindowClose = undefined;
            }
        };
    }, []);
    
    const handleToggleChat = () => {
       (window as any).Tawk_API?.toggle();
    }

    if (!isMounted || user?.role === 'admin' || user?.role === 'owner') {
        return null;
    }

    return (
        <Button 
            onClick={handleToggleChat} 
            className={cn(
                "fixed bottom-8 right-8 h-16 w-16 rounded-full shadow-lg z-50",
                "flex items-center justify-center transition-transform transform hover:scale-110 group"
            )}
            size="icon"
            aria-label={t('liveChat.open')}
        >
            <div className="relative">
                <div className={cn("transition-opacity duration-300", isWindowOpen ? 'opacity-0' : 'opacity-100')}>
                    <MessageSquare className="h-8 w-8 animate-wave" />
                </div>
                <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300", isWindowOpen ? 'opacity-100' : 'opacity-0')}>
                    <X className="h-8 w-8" />
                </div>
                <div className="absolute inset-0 rounded-full border-2 border-primary animate-ping-slow -z-10 group-hover:animate-none"></div>
            </div>
        </Button>
    );
}
