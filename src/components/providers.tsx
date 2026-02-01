'use client';

import { LanguageProvider } from "@/context/language-provider";
import { type PropsWithChildren } from "react";
import { FirebaseClientProvider } from '@/firebase';

export function Providers({ children }: PropsWithChildren) {
    return (
        <LanguageProvider>
            <FirebaseClientProvider>
                {children}
            </FirebaseClientProvider>
        </LanguageProvider>
    )
}
