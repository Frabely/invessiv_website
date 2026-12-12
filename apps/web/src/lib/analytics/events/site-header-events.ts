"use client";

import { AnalyticsEventName } from "@/common/constants/analytics/analytics-event-name";
import { AnalyticsPreferenceType } from "@/common/constants/analytics/analytics-preference-type";
import type { Locale } from "@/config/i18n";
import type { ColorTheme } from "@invessiv/common/constants/ui/color-themes";
import { trackAnalyticsEvent } from "@/lib/analytics/track-analytics-event";

export function trackSiteHeaderLanguageSwitch(nextLocale: Locale) {
  trackAnalyticsEvent(AnalyticsEventName.PreferenceChanged, {
    type: AnalyticsPreferenceType.Language,
    value: nextLocale,
  });
}

export function trackSiteHeaderThemeSwitch(nextTheme: ColorTheme) {
  trackAnalyticsEvent(AnalyticsEventName.PreferenceChanged, {
    type: AnalyticsPreferenceType.Theme,
    value: nextTheme,
  });
}
