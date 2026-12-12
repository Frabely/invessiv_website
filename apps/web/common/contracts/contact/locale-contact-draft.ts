import type { ContactFormValues } from "@invessiv/common/contracts/contact/forms/contact-form-values";

export type LocaleContactDraft = {
  /** Form values captured right before the locale route change. */
  values: ContactFormValues;
  /** Whether the visitor already started the form, so `form_started` is not reported twice. */
  started: boolean;
};
