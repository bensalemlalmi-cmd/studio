'use client';

import { useLanguage } from '@/context/language-provider';
import { Button } from '@/components/ui/button';

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={language === 'fr' ? 'secondary' : 'ghost'}
        size="sm"
        onClick={() => setLanguage('fr')}
      >
        FR
      </Button>
      <Button
        variant={language === 'ar' ? 'secondary' : 'ghost'}
        size="sm"
        onClick={() => setLanguage('ar')}
      >
        AR
      </Button>
    </div>
  );
}
