import type { AnalyticsFormPlacement } from "@/common/constants/analytics/analytics-form";
import type { ContactFormValues } from "@invessiv/common/contracts/contact/forms/contact-form-values";

const draftReaders = new Map<AnalyticsFormPlacement, () => ContactFormValues>();
const drafts = new Map<AnalyticsFormPlacement, ContactFormValues>();
let destination: string | undefined;

export function registerContactDraft(
  placement: AnalyticsFormPlacement,
  readDraft: () => ContactFormValues,
) {
  draftReaders.set(placement, readDraft);
  return () => {
    if (draftReaders.get(placement) === readDraft)
      draftReaders.delete(placement);
  };
}

export function captureContactDrafts(nextPathname: string) {
  destination = nextPathname;
  drafts.clear();
  for (const [placement, readDraft] of draftReaders) {
    drafts.set(placement, { ...readDraft(), honeypot: "" });
  }
}

export function takeContactDraft(placement: AnalyticsFormPlacement) {
  if (window.location.pathname !== destination) return;
  const draft = drafts.get(placement);
  drafts.delete(placement);
  return draft;
}
