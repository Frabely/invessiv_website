import { describe, expect, it } from "vitest";

import {
  COCKPIT_PROJECT_AREA_VALUES,
  CockpitProjectArea,
} from "@/common/constants/crm/cockpit-project-areas";

describe("CockpitProjectArea", () => {
  it("lists the areas in tab order without duplicates", () => {
    expect(COCKPIT_PROJECT_AREA_VALUES).toEqual([
      "tasks",
      "files",
      "feedback",
      "onboarding",
      "hours",
      "line-items",
    ]);
    expect(COCKPIT_PROJECT_AREA_VALUES).toEqual(
      Object.values(CockpitProjectArea),
    );
    expect(new Set(COCKPIT_PROJECT_AREA_VALUES).size).toBe(
      COCKPIT_PROJECT_AREA_VALUES.length,
    );
  });
});
