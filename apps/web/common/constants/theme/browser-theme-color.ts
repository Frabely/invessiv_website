import type { Theme } from "@/lib/theme/theme";

// Keep in sync with --color-bg in the shared UI theme tokens.
export const BROWSER_THEME_COLOR = {
  dark: "#191a1c",
  light: "#f6f5f2",
} satisfies Record<Theme, string>;
