// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_CONTACT_FORM_VALUES } from "@invessiv/common/defaults/contact/contact-form-values";
import { AnalyticsFormPlacement } from "@/common/constants/analytics/analytics-form";
import { localeContactDraftService } from "./locale-contact-draft-service";

const draft = {
  ...DEFAULT_CONTACT_FORM_VALUES,
  displayName: "Ada",
  honeypot: "bot",
  message: "Started before switching language",
};

describe("localeContactDraftService", () => {
  const unregisterAll: Array<() => void> = [];

  afterEach(() => {
    unregisterAll.splice(0).forEach((unregister) => unregister());
    window.history.replaceState({}, "", "/");
  });

  it("hands the captured draft to the form on the target route once", () => {
    unregisterAll.push(
      localeContactDraftService.register(
        AnalyticsFormPlacement.HomeContact,
        () => draft,
        () => true,
      ),
    );

    localeContactDraftService.capture("/en");
    window.history.replaceState({}, "", "/en");

    expect(
      localeContactDraftService.take(AnalyticsFormPlacement.HomeContact),
    ).toEqual({ values: { ...draft, honeypot: "" }, started: true });
    expect(
      localeContactDraftService.take(AnalyticsFormPlacement.HomeContact),
    ).toBeUndefined();
  });

  it("keeps an untouched form marked as not started", () => {
    unregisterAll.push(
      localeContactDraftService.register(
        AnalyticsFormPlacement.HomeContact,
        () => DEFAULT_CONTACT_FORM_VALUES,
        () => false,
      ),
    );

    localeContactDraftService.capture("/en");
    window.history.replaceState({}, "", "/en");

    expect(
      localeContactDraftService.take(AnalyticsFormPlacement.HomeContact),
    ).toEqual({ values: DEFAULT_CONTACT_FORM_VALUES, started: false });
  });

  it("keeps the draft away from other routes", () => {
    unregisterAll.push(
      localeContactDraftService.register(
        AnalyticsFormPlacement.HomeContact,
        () => draft,
        () => true,
      ),
    );

    localeContactDraftService.capture("/en");
    window.history.replaceState({}, "", "/en/privacy");

    expect(
      localeContactDraftService.take(AnalyticsFormPlacement.HomeContact),
    ).toBeUndefined();
  });

  it("ignores forms that unregistered before the capture", () => {
    localeContactDraftService.register(
      AnalyticsFormPlacement.LandingFinal,
      () => draft,
      () => true,
    )();

    localeContactDraftService.capture("/en");
    window.history.replaceState({}, "", "/en");

    expect(
      localeContactDraftService.take(AnalyticsFormPlacement.LandingFinal),
    ).toBeUndefined();
  });
});
