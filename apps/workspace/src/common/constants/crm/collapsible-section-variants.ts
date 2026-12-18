/** How a CRM section presents itself: a plain section, the body of an area tab or a collapsed card. */
export const CollapsibleSectionVariant = {
  Section: "section",
  Panel: "panel",
  Card: "card",
} as const;

export type CollapsibleSectionVariant =
  (typeof CollapsibleSectionVariant)[keyof typeof CollapsibleSectionVariant];

export const COLLAPSIBLE_SECTION_VARIANT_VALUES = [
  CollapsibleSectionVariant.Section,
  CollapsibleSectionVariant.Panel,
  CollapsibleSectionVariant.Card,
] as const;
