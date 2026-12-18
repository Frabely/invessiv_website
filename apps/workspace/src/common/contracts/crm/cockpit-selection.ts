import type { CockpitProjectArea } from "@/common/constants/crm/cockpit-project-areas";

/** What the cockpit URL selects below the customer: a project tab, an area inside it and possibly a feedback round. */
export type CockpitSelection = {
  customerFiles?: boolean;
  serviceRequestId?: string;
  projectId?: string;
  area?: CockpitProjectArea;
  feedbackRoundId?: string;
};
