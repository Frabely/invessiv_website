"use client";

import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LanguageProvider, ThemeProvider } from "@invessiv/ui";
import { COLOR_THEME_STORAGE_KEY } from "@invessiv/common/constants/ui/color-theme-storage";
import type { ColorTheme } from "@invessiv/common/constants/ui/color-themes";
import type { Locale } from "@/config/i18n";

import { getClerkLocalization } from "@/i18n/clerk-localization";
import { createClerkAppearance } from "./clerk-appearance";

type AppProvidersProps = {
  children: ReactNode;
  initialLocale: Locale;
  initialTheme: ColorTheme;
};

export function AppProviders({
  children,
  initialLocale,
  initialTheme,
}: AppProvidersProps) {
  const pathname = usePathname();

  return (
    <ClerkProvider
      appearance={createClerkAppearance()}
      localization={getClerkLocalization(initialLocale)}
    >
      <ThemeProvider
        initialTheme={initialTheme}
        storageKey={COLOR_THEME_STORAGE_KEY}
      >
        <LanguageProvider initialLocale={initialLocale} pathname={pathname}>
          {children}
        </LanguageProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}
