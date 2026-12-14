"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo } from "react";
import {
  ThemeProvider as NextThemesProvider,
  useTheme as useNextTheme,
} from "next-themes";
import { COLOR_THEME_COOKIE_MAX_AGE_SECONDS } from "@invessiv/common/constants/ui/color-theme-storage";
import {
  COLOR_THEME_VALUES,
  type ColorTheme,
} from "@invessiv/common/constants/ui/color-themes";
import { THEME_PROVIDER_MISSING_ERROR } from "@invessiv/common/constants/providers/provider-errors";
import {
  getNextColorTheme,
  resolveStoredColorTheme,
} from "@invessiv/common/patterns/ui/color-theme";

import { useIsBrowser } from "../../hooks/use-is-browser";

type ThemeContextValue = {
  theme: ColorTheme;
  setTheme: (theme: ColorTheme) => void;
  toggleTheme: () => void;
};

type ThemeSettings = {
  syncCookie?: boolean;
  initialTheme: ColorTheme;
  storageKey: string;
  themeColors?: Record<ColorTheme, string>;
};

export type ThemeProviderProps = ThemeSettings & {
  children: ReactNode;
};

const ThemeSettingsContext = createContext<ThemeSettings | null>(null);
const SUPPORTED_THEMES = [...COLOR_THEME_VALUES];

export function ThemeProvider({
  children,
  syncCookie = true,
  initialTheme,
  storageKey,
  themeColors,
}: ThemeProviderProps) {
  const settings = useMemo(
    () => ({ initialTheme, storageKey, themeColors, syncCookie }),
    [initialTheme, storageKey, themeColors, syncCookie],
  );

  return (
    <ThemeSettingsContext.Provider value={settings}>
      <NextThemesProvider
        attribute="data-theme"
        defaultTheme={initialTheme}
        disableTransitionOnChange
        enableColorScheme
        enableSystem={false}
        storageKey={storageKey}
        themes={SUPPORTED_THEMES}
      >
        {children}
      </NextThemesProvider>
    </ThemeSettingsContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const isBrowser = useIsBrowser();
  const { resolvedTheme, setTheme } = useNextTheme();
  const settings = useContext(ThemeSettingsContext);
  if (!settings) {
    throw new Error(THEME_PROVIDER_MISSING_ERROR);
  }

  const documentTheme =
    typeof document === "undefined"
      ? null
      : resolveStoredColorTheme(document.documentElement.dataset.theme);
  const theme =
    resolveStoredColorTheme(resolvedTheme) ??
    documentTheme ??
    settings.initialTheme;
  const { storageKey, themeColors, syncCookie } = settings;

  useEffect(() => {
    if (themeColors) {
      document
        .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.setAttribute("content", themeColors[theme]);
    }
    if (syncCookie) {
      document.cookie = `${storageKey}=${theme}; Path=/; Max-Age=${COLOR_THEME_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
    }
  }, [storageKey, syncCookie, theme, themeColors]);

  return {
    // Match static markup during hydration even when storage overrides the default.
    theme: isBrowser ? theme : settings.initialTheme,
    setTheme,
    toggleTheme: () => {
      setTheme(getNextColorTheme(theme));
    },
  };
}
