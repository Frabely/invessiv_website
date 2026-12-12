import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BROWSER_THEME_COLOR } from "@invessiv/common/constants/ui/browser-theme-colors";

describe("BROWSER_THEME_COLOR", () => {
  it("matches --color-bg of the dark and light tokens", () => {
    const tokens = readFileSync(
      new URL("./tokens.css", import.meta.url),
      "utf8",
    );
    const colors = [
      ...tokens.matchAll(/--color-bg:\s*(#[0-9a-fA-F]{3,8})\s*;/g),
    ].map(([, color]) => color.toLowerCase());

    expect(colors).toEqual([
      BROWSER_THEME_COLOR.dark,
      BROWSER_THEME_COLOR.light,
    ]);
  });
});
