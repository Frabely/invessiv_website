import { describe, expect, it } from "vitest";

import {
  COLLAPSIBLE_SECTION_VARIANT_VALUES,
  CollapsibleSectionVariant,
} from "@/common/constants/crm/collapsible-section-variants";

describe("CollapsibleSectionVariant", () => {
  it("lists every variant exactly once", () => {
    expect(COLLAPSIBLE_SECTION_VARIANT_VALUES).toEqual([
      "section",
      "panel",
      "card",
    ]);
    expect(COLLAPSIBLE_SECTION_VARIANT_VALUES).toEqual(
      Object.values(CollapsibleSectionVariant),
    );
    expect(new Set(COLLAPSIBLE_SECTION_VARIANT_VALUES).size).toBe(
      COLLAPSIBLE_SECTION_VARIANT_VALUES.length,
    );
  });
});
