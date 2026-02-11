'use client';

import React, { createContext, useContext, useState, ReactNode, useMemo, useEffect } from 'react';
import fr from '@/lib/i18n/fr.json';
import ar from '@/lib/i18n/ar.json';

type Language = 'fr' | 'ar';

const dictionaries: Record<Language, any> = {
  fr,
  ar,
};

const rtlLanguages = ['ar', 'he', 'fa'];

const getDirection = (lang: string) => {
    return rtlLanguages.includes(lang) ? 'rtl' : 'ltr';
}

const getFontFamily = (lang: string) => {
    return lang === 'ar' ? 'Cairo' : 'Inter';
}

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, variables?: Record<string, string | number>) => string;
  dir: 'ltr' | 'rtl';
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>('fr');

  useEffect(() => {
    const root = document.documentElement;
    const direction = getDirection(language);
    root.lang = language;
    root.dir = direction;
    root.style.setProperty('--font-family', getFontFamily(language));
  }, [language]);

  const t = (key: string, variables?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let result = dictionaries[language];
    for (const k of keys) {
      result = result?.[k];
      if (result === undefined) {
        console.warn(`Translation not found for key: ${key}`);
        return key; // Return key if translation not found
      }
    }

    if (typeof result === 'string' && variables) {
      return Object.entries(variables).reduce((acc, [varKey, varValue]) => {
        return acc.replace(`{${varKey}}`, String(varValue));
      }, result);
    }
    
    return result;
  };
  
  const direction = useMemo(() => getDirection(language), [language]);

  const value = {
    language,
    setLanguage,
    t,
    dir: direction,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
