import { ColorTheme } from "./color-themes";

/** Mirrors --color-bg per theme in packages/ui/src/styles/tokens.css; a test there keeps both in sync. */
export const BROWSER_THEME_COLOR = {
  [ColorTheme.Dark]: "#191a1c",
  [ColorTheme.Light]: "#f6f5f2",
} satisfies Record<ColorTheme, string>;
