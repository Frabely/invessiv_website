import { describe, expect, it } from "vitest";

import { CockpitProjectArea } from "@/common/constants/crm/cockpit-project-areas";
import {
  buildCustomerCreateHref,
  buildCustomerCockpitCloseHref,
  buildCustomerCockpitHref,
  buildCustomerDialogCloseHref,
  buildCustomerEditHref,
  readCustomerDialogRequest,
  readCustomerCockpitId,
  readCockpitFeedbackRoundId,
  readCockpitProjectArea,
  readCockpitProjectId,
} from "@/common/patterns/crm/customer-dialog-query";

const CUSTOMER_ID = "0b8a5f7e-3f2d-4c1b-9a8e-7d6c5b4a3f21";

describe("readCustomerDialogRequest", () => {
  it("opens the create dialog", () => {
    expect(readCustomerDialogRequest({ mode: "create" })).toEqual({
      mode: "create",
    });
  });

  it("opens the edit dialog only together with an id", () => {
    expect(
      readCustomerDialogRequest({ mode: "edit", edit: CUSTOMER_ID }),
    ).toEqual({ mode: "edit", customerId: CUSTOMER_ID });
    expect(readCustomerDialogRequest({ mode: "edit" })).toBeNull();
    expect(readCustomerDialogRequest({ mode: "edit", edit: " " })).toBeNull();
  });

  it("ignores unknown modes and repeated params", () => {
    expect(readCustomerDialogRequest({ mode: "delete" })).toBeNull();
    expect(readCustomerDialogRequest({ mode: ["create", "edit"] })).toBeNull();
    expect(readCustomerDialogRequest({})).toBeNull();
  });
});

describe("customer dialog hrefs", () => {
  it("builds create and edit hrefs on the given base path", () => {
    expect(buildCustomerCreateHref("/de/crm")).toBe("/de/crm?mode=create");
    expect(buildCustomerEditHref("/de/crm", CUSTOMER_ID)).toBe(
      `/de/crm?mode=edit&edit=${CUSTOMER_ID}`,
    );
  });

  it("preserves list state and removes dialog state", () => {
    const query = "page=2&sort=name_asc&mode=edit&edit=old";
    expect(buildCustomerCreateHref("/de/crm", query)).toBe(
      "/de/crm?page=2&sort=name_asc&mode=create",
    );
    expect(buildCustomerEditHref("/de/crm", CUSTOMER_ID, query)).toBe(
      `/de/crm?page=2&sort=name_asc&mode=edit&edit=${CUSTOMER_ID}`,
    );
    expect(buildCustomerDialogCloseHref("/de/crm", query)).toBe(
      "/de/crm?page=2&sort=name_asc",
    );
  });
});

describe("customer cockpit hrefs", () => {
  it("preserves an open edit dialog and removes only the cockpit id on close", () => {
    const query = `page=2&mode=edit&edit=${CUSTOMER_ID}`;
    expect(buildCustomerCockpitHref("/de/crm", CUSTOMER_ID, query)).toBe(
      `/de/crm?${query}&cockpit=${CUSTOMER_ID}`,
    );
    expect(
      buildCustomerCockpitCloseHref(
        "/de/crm",
        `${query}&cockpit=${CUSTOMER_ID}`,
      ),
    ).toBe(`/de/crm?${query}`);
    expect(readCustomerCockpitId({ cockpit: CUSTOMER_ID })).toBe(CUSTOMER_ID);
  });

  it("opens a project tab and a feedback round inside the cockpit", () => {
    const href = buildCustomerCockpitHref("/de/crm", CUSTOMER_ID, "page=2", {
      projectId: "p-1",
      feedbackRoundId: "r-1",
    });
    expect(href).toBe(
      `/de/crm?page=2&cockpit=${CUSTOMER_ID}&project=p-1&feedbackRound=r-1&area=feedback`,
    );
    const params = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(readCockpitProjectId(params)).toBe("p-1");
    expect(readCockpitFeedbackRoundId(params)).toBe("r-1");
  });

  it("drops a round without project and the selection of another cockpit", () => {
    expect(
      buildCustomerCockpitHref("/de/crm", CUSTOMER_ID, "", {
        feedbackRoundId: "r-1",
      }),
    ).toBe(`/de/crm?cockpit=${CUSTOMER_ID}`);
    expect(
      buildCustomerCockpitHref(
        "/de/crm",
        CUSTOMER_ID,
        "cockpit=other&project=p-9&feedbackRound=r-9",
      ),
    ).toBe(`/de/crm?cockpit=${CUSTOMER_ID}`);
  });

  it("closes project tab and round together with the cockpit", () => {
    expect(
      buildCustomerCockpitCloseHref(
        "/de/crm",
        `page=2&cockpit=${CUSTOMER_ID}&project=p-1&feedbackRound=r-1`,
      ),
    ).toBe("/de/crm?page=2");
  });
});

const PROJECT_ID = "5e1c2a3b-4d5e-4f60-8a71-92b3c4d5e6f7";
const OTHER_PROJECT_ID = "6f2d3b4c-5e6f-4071-9b82-a3c4d5e6f708";
const ROUND_ID = "7a3e4c5d-6f70-4182-8c93-b4d5e6f70819";
const OTHER_CUSTOMER_ID = "8b4f5d6e-7081-4293-9da4-c5e6f708192a";

const paramsOf = (href: string) =>
  new URL(href, "https://workspace.test").searchParams;

describe("cockpit project area", () => {
  it("reads only known areas", () => {
    expect(readCockpitProjectArea({ area: "files" })).toBe("files");
    expect(readCockpitProjectArea({ area: "invoices" })).toBeNull();
    expect(readCockpitProjectArea({ area: ["files", "tasks"] })).toBeNull();
    expect(readCockpitProjectArea({})).toBeNull();
  });

  it("sets the area of a selection", () => {
    const params = paramsOf(
      buildCustomerCockpitHref("/de/crm", CUSTOMER_ID, "", {
        projectId: PROJECT_ID,
        area: CockpitProjectArea.Files,
      }),
    );
    expect(params.get("project")).toBe(PROJECT_ID);
    expect(params.get("area")).toBe("files");
  });

  it("replaces a stale area when a round is selected", () => {
    const query = `cockpit=${CUSTOMER_ID}&project=${PROJECT_ID}&area=tasks`;
    const params = paramsOf(
      buildCustomerCockpitHref("/de/crm", CUSTOMER_ID, query, {
        projectId: PROJECT_ID,
        feedbackRoundId: ROUND_ID,
      }),
    );
    expect(params.get("area")).toBe("feedback");
    expect(params.get("feedbackRound")).toBe(ROUND_ID);
  });

  it("keeps the area when switching projects", () => {
    const query = `cockpit=${CUSTOMER_ID}&project=${PROJECT_ID}&area=files`;
    const params = paramsOf(
      buildCustomerCockpitHref("/de/crm", CUSTOMER_ID, query, {
        projectId: OTHER_PROJECT_ID,
      }),
    );
    expect(params.get("area")).toBe("files");
    expect(params.get("project")).toBe(OTHER_PROJECT_ID);
  });

  it("drops the area with another customer and on close", () => {
    const query = `cockpit=${OTHER_CUSTOMER_ID}&project=${PROJECT_ID}&area=files&page=2`;
    expect(
      paramsOf(buildCustomerCockpitHref("/de/crm", CUSTOMER_ID, query)).get(
        "area",
      ),
    ).toBeNull();
    expect(buildCustomerCockpitCloseHref("/de/crm", query)).toBe(
      "/de/crm?page=2",
    );
  });
});
