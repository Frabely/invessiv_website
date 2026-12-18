import { beforeEach, describe, expect, it, vi } from "vitest";

import { Permission } from "@invessiv/common/constants/auth/permissions";
import type { CockpitProjectDto } from "@/common/contracts/crm/cockpit-project.dto";
import { buildOpenFeedbackKpiViewModel } from "@/lib/workspace/crm/open-feedback-kpi-view-model";
import { workspaceActorWith } from "@/server/tests/support/workspace-auth-fixtures";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({ listFeedbackInbox: vi.fn() }));
vi.mock(
  "@/server/workspace/crm/query-handler/list-feedback-inbox.query-handler",
  () => ({ listFeedbackInbox: mocks.listFeedbackInbox }),
);

const CUSTOMER_ID = "11111111-1111-4111-8111-111111111111";
const PROJECT_A = "33333333-3333-4333-8333-333333333333";
const PROJECT_B = "44444444-4444-4444-8444-444444444444";
const projects = [
  { id: PROJECT_A, title: "A", project: null },
  { id: PROJECT_B, title: "B", project: null },
] as unknown as CockpitProjectDto[];

describe("buildOpenFeedbackKpiViewModel", () => {
  beforeEach(() => mocks.listFeedbackInbox.mockReset());

  it("returns null without querying when no project of the customer is readable", async () => {
    await expect(
      buildOpenFeedbackKpiViewModel({
        actor: workspaceActorWith([]),
        customerId: CUSTOMER_ID,
        projects,
      }),
    ).resolves.toBeNull();
    expect(mocks.listFeedbackInbox).not.toHaveBeenCalled();
  });

  it("counts open and new rounds and targets the first round of the queue", async () => {
    mocks.listFeedbackInbox.mockResolvedValue({
      items: [
        { id: "round-new", projectId: PROJECT_B, unread: true },
        { id: "round-old", projectId: PROJECT_A, unread: false },
      ],
      customers: [],
    });
    const actor = workspaceActorWith([Permission.ProjectsRead]);
    await expect(
      buildOpenFeedbackKpiViewModel({
        actor,
        customerId: CUSTOMER_ID,
        projects,
      }),
    ).resolves.toEqual({
      openCount: 2,
      unreadCount: 1,
      next: { projectId: PROJECT_B, roundId: "round-new" },
    });
    expect(mocks.listFeedbackInbox).toHaveBeenCalledWith(
      { status: null, unreadOnly: false, customerId: CUSTOMER_ID },
      actor,
    );
  });

  it("has no target without open rounds", async () => {
    mocks.listFeedbackInbox.mockResolvedValue({ items: [], customers: [] });
    await expect(
      buildOpenFeedbackKpiViewModel({
        actor: workspaceActorWith([Permission.ProjectsRead]),
        customerId: CUSTOMER_ID,
        projects,
      }),
    ).resolves.toEqual({ openCount: 0, unreadCount: 0, next: null });
  });
});
