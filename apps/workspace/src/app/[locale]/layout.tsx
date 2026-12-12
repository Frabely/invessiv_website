import "../globals.css";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers/app-providers";
import { figtree } from "@/config/fonts";
import { isSupportedLocale, type Locale } from "@/config/i18n";
import { getWorkspacePageContent } from "@/i18n/dictionaries/workspace";
import { SITE_NAME, WORKSPACE_URL } from "@/lib/site-metadata";
import {
  COLOR_THEME_STORAGE_KEY,
  DEFAULT_COLOR_THEME,
} from "@invessiv/common/constants/ui/color-theme-storage";
import { resolveStoredColorTheme } from "@invessiv/common/patterns/ui/color-theme";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  metadataBase: new URL(WORKSPACE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  manifest: "/manifest.webmanifest",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
      nosnippet: true,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon.ico" }],
    apple: [
      {
        url: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

type LocaleLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const activeLocale = locale as Locale;
  const cookieStore = await cookies();
  const initialTheme =
    resolveStoredColorTheme(cookieStore.get(COLOR_THEME_STORAGE_KEY)?.value) ??
    DEFAULT_COLOR_THEME;
  const content = getWorkspacePageContent(activeLocale);

  return (
    <html
      className={figtree.variable}
      lang={activeLocale}
      suppressHydrationWarning
    >
      <body>
        <a className="skip-link" href="#main-content">
          {content.shell.skipLinkLabel}
        </a>
        <AppProviders initialLocale={activeLocale} initialTheme={initialTheme}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
