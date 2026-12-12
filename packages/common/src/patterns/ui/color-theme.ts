import {
  COLOR_THEME_VALUES,
  ColorTheme,
} from "../../constants/ui/color-themes";

const NEXT_COLOR_THEME = {
  [ColorTheme.Dark]: ColorTheme.Light,
  [ColorTheme.Light]: ColorTheme.Dark,
} satisfies Record<ColorTheme, ColorTheme>;

export function isColorTheme(
  value: string | null | undefined,
): value is ColorTheme {
  return COLOR_THEME_VALUES.some((theme) => theme === value);
}

export function resolveStoredColorTheme(
  value: string | null | undefined,
): ColorTheme | null {
  return isColorTheme(value) ? value : null;
}

export function getNextColorTheme(theme: ColorTheme): ColorTheme {
  return NEXT_COLOR_THEME[theme];
}
