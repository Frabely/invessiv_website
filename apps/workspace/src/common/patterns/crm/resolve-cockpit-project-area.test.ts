import { describe, expect, it } from "vitest";

import { COCKPIT_PROJECT_AREA_VALUES } from "@/common/constants/crm/cockpit-project-areas";
import { resolveCockpitProjectArea } from "@/common/patterns/crm/resolve-cockpit-project-area";

const ALL = COCKPIT_PROJECT_AREA_VALUES;

describe("resolveCockpitProjectArea", () => {
  it("opens nothing without readable areas", () => {
    expect(
      resolveCockpitProjectArea({
        requested: "tasks",
        available: [],
        roundRequested: true,
      }),
    ).toBeNull();
  });

  it("opens the requested area when it is readable", () => {
    expect(
      resolveCockpitProjectArea({
        requested: "hours",
        available: ALL,
        roundRequested: true,
      }),
    ).toBe("hours");
  });

  it("opens feedback for a requested round without a usable area", () => {
    expect(
      resolveCockpitProjectArea({
        requested: null,
        available: ALL,
        roundRequested: true,
      }),
    ).toBe("feedback");
    expect(
      resolveCockpitProjectArea({
        requested: "hours",
        available: ["tasks", "feedback"],
        roundRequested: true,
      }),
    ).toBe("feedback");
  });

  it("falls back to the first readable area", () => {
    expect(
      resolveCockpitProjectArea({
        requested: null,
        available: ALL,
        roundRequested: false,
      }),
    ).toBe("tasks");
    expect(
      resolveCockpitProjectArea({
        requested: "hours",
        available: ["files", "onboarding"],
        roundRequested: false,
      }),
    ).toBe("files");
  });
});
