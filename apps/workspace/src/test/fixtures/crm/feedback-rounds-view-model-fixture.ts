import { FeedbackRoundStatus } from "@invessiv/common/constants/crm/feedback-round-statuses";
import type { FeedbackRoundDto } from "@invessiv/common/contracts/crm/feedback-round.dto";
import type { FeedbackRoundSummaryDto } from "@invessiv/common/contracts/crm/feedback-round-summary.dto";
import type { ProjectFeedbackRoundsDto } from "@invessiv/common/contracts/crm/project-feedback-rounds.dto";
import type { FeedbackRoundsViewModel } from "@/common/contracts/crm/feedback-rounds-view-model";

export function feedbackRoundSummaryFixture(
  overrides: Partial<FeedbackRoundSummaryDto> = {},
): FeedbackRoundSummaryDto {
  return {
    id: "round-1",
    roundNumber: 1,
    status: FeedbackRoundStatus.Submitted,
    handedOverAt: "2026-09-28T09:00:00.000Z",
    previewUrl: null,
    dueOn: null,
    submittedAt: "2026-09-29T09:00:00.000Z",
    completedAt: null,
    approvedAt: null,
    itemCount: 1,
    unread: true,
    ...overrides,
  };
}

export function feedbackRoundDetailFixture(
  overrides: Partial<FeedbackRoundDto> = {},
): FeedbackRoundDto {
  return {
    id: "round-1",
    projectId: "project-1",
    customerId: "customer-1",
    roundNumber: 1,
    status: FeedbackRoundStatus.Submitted,
    previewUrl: null,
    handoverNote: null,
    dueOn: null,
    areaOptions: [],
    handedOverByMemberId: "member-1",
    handedOverAt: "2026-09-28T09:00:00.000Z",
    draftUpdatedAt: null,
    draftUpdatedByName: null,
    submittedAt: "2026-09-29T09:00:00.000Z",
    submittedByPortalMembershipId: "membership-1",
    submittedByName: "Anna",
    customerNotice: null,
    startedAt: null,
    completedAt: null,
    completedByMemberId: null,
    approvedAt: null,
    approvedByPortalMembershipId: null,
    readAt: null,
    items: [
      {
        id: "item-1",
        position: 0,
        areaLabel: null,
        kind: null,
        body: "<script>alert(1)</script>",
        result: null,
        resultNote: null,
        resultSetByMemberId: null,
        resultSetAt: null,
        createdByPortalMembershipId: "membership-1",
        attachments: [],
        resultHistory: [],
        clarifications: [],
        version: 1,
      },
    ],
    version: 2,
    createdAt: "2026-09-28T09:00:00.000Z",
    updatedAt: "2026-09-29T09:00:00.000Z",
    ...overrides,
  };
}

export function feedbackRoundsViewModelFixture(
  overrides: Partial<FeedbackRoundsViewModel> = {},
  overview: Partial<ProjectFeedbackRoundsDto> = {},
): FeedbackRoundsViewModel {
  return {
    projectId: "project-1",
    overview: {
      projectId: "project-1",
      quota: {
        included: 2,
        used: 0,
        remaining: 2,
        activeRoundNumber: null,
        approvedRoundNumber: null,
      },
      rounds: [],
      feedbackAreas: ["Home"],
      nextRoundNumber: 1,
      canHandOver: true,
      handOverBlocker: null,
      ...overview,
    },
    detail: null,
    canWrite: true,
    canReadFiles: true,
    defaultPreviewUrl: null,
    roundProgress: {
      activeRoundNumber: null,
      completedRoundNumber: null,
      approvedRoundNumber: null,
    },
    processSteps: ["Design", "Development", "Launch"],
    feedbackRoundPositions: [1, 2],
    ...overrides,
  };
}
