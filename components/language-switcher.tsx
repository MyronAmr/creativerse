'use client';

import { useI18n } from '@/contexts/i18n-context';
import { Button } from '@/components/ui/button';

export function LanguageSwitcher() {
  const { language, setLanguage } = useI18n();

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  return (
    <Button variant="ghost" onClick={toggleLanguage}>
      {language === 'en' ? '🇪🇬 عربي' : '🇬🇧 English'}
    </Button>
  );
}
