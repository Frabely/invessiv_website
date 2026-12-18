import "server-only";

import { Permission } from "@invessiv/common/constants/auth/permissions";
import type { WorkspaceActor } from "@/common/contracts/auth/workspace-actor";
import type { CockpitProjectDto } from "@/common/contracts/crm/cockpit-project.dto";
import type { OpenFeedbackKpiViewModel } from "@/common/contracts/crm/open-feedback-kpi-view-model";
import { canOn } from "@/common/patterns/auth/can-on";
import { listFeedbackInbox } from "@/server/workspace/crm/query-handler/list-feedback-inbox.query-handler";

/**
 * Counts the customer's rounds the team is on turn in, from the same source and order as the
 * feedback inbox. Returns null without querying when no project of the customer is readable.
 */
export async function buildOpenFeedbackKpiViewModel(options: {
  actor: WorkspaceActor;
  customerId: string;
  projects: readonly CockpitProjectDto[];
}): Promise<OpenFeedbackKpiViewModel | null> {
  const { actor, customerId, projects } = options;
  const canReadAny = projects.some((project) =>
    canOn(actor, Permission.ProjectsRead, {
      customerId,
      projectId: project.id,
    }),
  );
  if (!canReadAny) return null;

  const { items } = await listFeedbackInbox(
    { status: null, unreadOnly: false, customerId },
    actor,
  );
  const first = items[0];
  return {
    openCount: items.length,
    unreadCount: items.filter((item) => item.unread).length,
    next: first ? { projectId: first.projectId, roundId: first.id } : null,
  };
}
