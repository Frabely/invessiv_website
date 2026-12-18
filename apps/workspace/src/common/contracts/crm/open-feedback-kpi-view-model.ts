import type { CockpitFeedbackRoundTarget } from "@/common/contracts/crm/cockpit-feedback-round-target";

/** The cockpit figure "open feedback": the rounds the team is on turn in, as in the feedback inbox. */
export type OpenFeedbackKpiViewModel = {
  openCount: number;
  unreadCount: number;
  /** The first round in inbox order (unread first, then oldest submission); null without open rounds. */
  next: CockpitFeedbackRoundTarget | null;
};
