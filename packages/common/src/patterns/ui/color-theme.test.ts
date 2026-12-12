import { describe, expect, it } from "vitest";
import {
  getNextColorTheme,
  isColorTheme,
  resolveStoredColorTheme,
} from "@invessiv/common/patterns/ui/color-theme";

describe("color theme helpers", () => {
  it("returns the next theme for both supported themes", () => {
    expect(getNextColorTheme("dark")).toBe("light");
    expect(getNextColorTheme("light")).toBe("dark");
  });

  it("accepts only supported stored values", () => {
    expect(isColorTheme("light")).toBe(true);
    expect(resolveStoredColorTheme("dark")).toBe("dark");
    expect(resolveStoredColorTheme("sepia")).toBeNull();
    expect(resolveStoredColorTheme(undefined)).toBeNull();
  });
});
