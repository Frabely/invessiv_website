/** Work areas inside a cockpit project, in tab order: daily work first, rare setup last. */
export const CockpitProjectArea = {
  Tasks: "tasks",
  Files: "files",
  Feedback: "feedback",
  Onboarding: "onboarding",
  Hours: "hours",
  LineItems: "line-items",
} as const;

export type CockpitProjectArea =
  (typeof CockpitProjectArea)[keyof typeof CockpitProjectArea];

export const COCKPIT_PROJECT_AREA_VALUES = [
  CockpitProjectArea.Tasks,
  CockpitProjectArea.Files,
  CockpitProjectArea.Feedback,
  CockpitProjectArea.Onboarding,
  CockpitProjectArea.Hours,
  CockpitProjectArea.LineItems,
] as const;
