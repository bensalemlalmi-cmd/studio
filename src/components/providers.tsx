'use client';

import { LanguageProvider } from "@/context/language-provider";
import { type PropsWithChildren } from "react";

export function Providers({ children }: PropsWithChildren) {
    return (
        <LanguageProvider>
            {children}
        </LanguageProvider>
    )
}
