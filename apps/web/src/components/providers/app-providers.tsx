"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LanguageProvider, ThemeProvider } from "@invessiv/ui";
import { COLOR_THEME_STORAGE_KEY } from "@invessiv/common/constants/ui/color-theme-storage";
import type { ColorTheme } from "@invessiv/common/constants/ui/color-themes";
import { BROWSER_THEME_COLOR } from "@invessiv/common/constants/ui/browser-theme-colors";
import type { Locale } from "@/config/i18n";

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
    <ThemeProvider
      initialTheme={initialTheme}
      storageKey={COLOR_THEME_STORAGE_KEY}
      syncCookie={false}
      themeColors={BROWSER_THEME_COLOR}
    >
      <LanguageProvider initialLocale={initialLocale} pathname={pathname}>
        {children}
      </LanguageProvider>
    </ThemeProvider>
  );
}
