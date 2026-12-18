"use client";

import { LanguageTransition } from "@/components/providers/LanguageTransition";
import { LanguageProvider } from "@/i18n/LanguageProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return <LanguageProvider><LanguageTransition>{children}</LanguageTransition></LanguageProvider>;
}