
'use client';

import { useI18n } from '@/contexts/i18n-context';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="py-6 md:px-8 md:py-0">
      <div className="container flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row">
        <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
          {t('footer.copyright').replace('{year}', new Date().getFullYear().toString())}
        </p>
         <nav className="flex gap-4 items-center">
             <Link href="/policy" className="text-sm text-muted-foreground hover:text-primary">
                Privacy Policy
             </Link>
             <Link href="/contact" className="text-sm text-muted-foreground hover:text-primary">
                Contact
             </Link>
        </nav>
      </div>
    </footer>
  );
}
