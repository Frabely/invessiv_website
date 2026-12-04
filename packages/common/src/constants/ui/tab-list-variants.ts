export const TabListVariant = {
  Default: "default",
  Prominent: "prominent",
} as const;

export type TabListVariant =
  (typeof TabListVariant)[keyof typeof TabListVariant];
