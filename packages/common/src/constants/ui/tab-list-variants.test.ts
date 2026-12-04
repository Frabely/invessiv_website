import { describe, expect, it } from "vitest";
import { TabListVariant } from "./tab-list-variants";

describe("TabListVariant", () => {
  it("contains the exact layout variants without duplicate values", () => {
    expect(TabListVariant).toEqual({
      Default: "default",
      Prominent: "prominent",
    });
    const values = Object.values(TabListVariant);
    expect(new Set(values).size).toBe(values.length);
  });
});
