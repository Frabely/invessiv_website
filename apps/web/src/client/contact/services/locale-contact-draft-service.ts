import type { AnalyticsFormPlacement } from "@/common/constants/analytics/analytics-form";
import type { LocaleContactDraft } from "@/common/contracts/contact/locale-contact-draft";
import type { ContactFormValues } from "@invessiv/common/contracts/contact/forms/contact-form-values";

// Memory only: the draft survives the locale route change, never a reload.
const draftReaders = new Map<
  AnalyticsFormPlacement,
  () => LocaleContactDraft
>();
const drafts = new Map<AnalyticsFormPlacement, LocaleContactDraft>();
let destination: string | undefined;

export const localeContactDraftService = {
  register(
    placement: AnalyticsFormPlacement,
    readDraft: () => ContactFormValues,
    readStarted: () => boolean,
  ) {
    const readEntry = () => ({ values: readDraft(), started: readStarted() });
    draftReaders.set(placement, readEntry);
    return () => {
      if (draftReaders.get(placement) === readEntry) {
        draftReaders.delete(placement);
      }
    };
  },

  capture(nextPathname: string) {
    destination = nextPathname;
    drafts.clear();
    for (const [placement, readEntry] of draftReaders) {
      const { values, started } = readEntry();
      drafts.set(placement, { values: { ...values, honeypot: "" }, started });
    }
  },

  take(placement: AnalyticsFormPlacement) {
    if (window.location.pathname !== destination) {
      return undefined;
    }
    const draft = drafts.get(placement);
    drafts.delete(placement);
    return draft;
  },
};
