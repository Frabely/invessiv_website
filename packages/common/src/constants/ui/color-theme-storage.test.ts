import { describe, expect, it } from "vitest";
import {
  COLOR_THEME_COOKIE_MAX_AGE_SECONDS,
  COLOR_THEME_STORAGE_KEY,
  DEFAULT_COLOR_THEME,
} from "./color-theme-storage";
import { ColorTheme } from "./color-themes";

describe("color theme storage", () => {
  it("keeps the stored theme key and cookie lifetime stable", () => {
    expect(COLOR_THEME_STORAGE_KEY).toBe("invessiv-theme");
    expect(COLOR_THEME_COOKIE_MAX_AGE_SECONDS).toBe(31_536_000);
    expect(DEFAULT_COLOR_THEME).toBe(ColorTheme.Dark);
  });
});
