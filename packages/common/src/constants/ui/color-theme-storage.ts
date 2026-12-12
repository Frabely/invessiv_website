import { ColorTheme } from "./color-themes";

export const DEFAULT_COLOR_THEME: ColorTheme = ColorTheme.Dark;

/** Shared by localStorage (next-themes) and the cookie the server reads for the first render. */
export const COLOR_THEME_STORAGE_KEY = "invessiv-theme";

export const COLOR_THEME_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
