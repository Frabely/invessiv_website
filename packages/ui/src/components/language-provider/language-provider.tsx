"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  type Locale,
  SUPPORTED_LOCALES,
} from "@invessiv/common/contracts/i18n/locale";
import { LANGUAGE_PROVIDER_MISSING_ERROR } from "@invessiv/common/constants/providers/provider-errors";

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

export type LanguageProviderProps = {
  children: ReactNode;
  initialLocale: Locale;
  /** Current route pathname; the app passes it in because the package stays free of next/*. */
  pathname: string | null;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getLocaleFromPathname(pathname: string | null) {
  const firstSegment = pathname?.split("/").filter(Boolean)[0];
  return SUPPORTED_LOCALES.find((locale) => locale === firstSegment) ?? null;
}

export function LanguageProvider({
  children,
  initialLocale,
  pathname,
}: LanguageProviderProps) {
  const [localOverride, setLocalOverride] = useState<Locale | null>(null);
  const locale =
    getLocaleFromPathname(pathname) ?? localOverride ?? initialLocale;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LanguageContextValue>(
    () => ({ locale, setLocale: setLocalOverride }),
    [locale],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error(LANGUAGE_PROVIDER_MISSING_ERROR);
  }
  return context;
}
