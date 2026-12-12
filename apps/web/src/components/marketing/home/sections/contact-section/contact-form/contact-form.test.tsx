// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContactSubmissionOrigin } from "@invessiv/common/constants/contact/contact-submission-origin";
import { localeContactDraftService } from "@/client/contact/services/locale-contact-draft-service";
import { ContactForm } from "./contact-form";

vi.mock("@invessiv/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@invessiv/ui")>()),
  useLanguage: () => ({ locale: "de" }),
}));

const { submitDiscoveryCall, submitQuickContact, trackAnalyticsEvent } =
  vi.hoisted(() => ({
    submitDiscoveryCall: vi
      .fn()
      .mockResolvedValue({ ok: true, requestId: "request-1" }),
    submitQuickContact: vi
      .fn()
      .mockResolvedValue({ ok: true, requestId: "request-2" }),
    trackAnalyticsEvent: vi.fn(),
  }));
vi.mock("@/client/contact/services/contact-form-service", () => ({
  createCalendlyPrefillHref: () => "https://calendly.com/invessiv/30min",
  submitDiscoveryCall,
  submitQuickContact,
}));
vi.mock("@/lib/analytics/track-analytics-event", () => ({
  trackAnalyticsEvent,
}));

afterEach(() => {
  cleanup();
  submitDiscoveryCall.mockClear();
  submitQuickContact.mockClear();
  trackAnalyticsEvent.mockClear();
});

const copy = {
  callSubmitLabel: "Weiter zur Terminauswahl",
  callSubmitSuccess: "Termin wird geöffnet",
  callSubmittingLabel: "Öffnet",
  consentLabel: "Ich stimme zu",
  emailLabel: "E-Mail",
  fieldErrorConsentRequired: "Zustimmung erforderlich",
  fieldErrorInvalidEmail: "Ungültige E-Mail",
  fieldErrorRequired: "Pflichtfeld",
  messageLabel: "Nachricht",
  messagePlaceholder: "",
  nameLabel: "Name",
  privacyLabel: "Datenschutz",
  privacySuffix: " zu.",
  projectScopeLabel: "Leistungsmodell (optional)",
  projectScopeOptions: {
    landing_page: "Landingpage",
    compact_website: "Kompakte Website",
    business_website: "Business Website",
  },
  requiredHint: "* Pflichtfelder",
  honeypotLabel: "Bitte nicht ausfüllen",
  submitErrorGeneric: "Fehler",
  submitErrorRateLimited: "Zu viele Anfragen",
  emailQuestion: "Doch lieber schreiben?",
  emailNote: "Formular per Mail, Antwort in 24 Stunden.",
  emailSubmitLabel: "Anfrage senden",
  emailSubmittingLabel: "Wird gesendet",
  emailSubmitSuccess: "Anfrage ist da.",
  emailSubmitErrorDelivery: "Zustellung fehlgeschlagen",
};

describe("ContactForm", () => {
  it("marks the required controls natively and keeps their visible asterisks decorative", () => {
    render(
      <ContactForm
        calendlyHref="/booking"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );
    const controls = [
      screen.getByRole("textbox", { name: copy.nameLabel }),
      screen.getByRole("textbox", { name: copy.emailLabel }),
      screen.getByRole("checkbox"),
    ];
    for (const control of controls) {
      expect(control.hasAttribute("required")).toBe(true);
    }
    const markers = screen.getAllByText("*", { exact: true });
    expect(markers).toHaveLength(3);
    for (const marker of markers) {
      expect(marker.matches('span[aria-hidden="true"]')).toBe(true);
    }
  });

  it.each(["call", "email"] as const)(
    "ignores a late %s response after unmount",
    async (channel) => {
      let resolve!: (value: { ok: boolean; requestId: string }) => void;
      const pending = new Promise<{ ok: boolean; requestId: string }>((res) => {
        resolve = res;
      });
      const submit =
        channel === "call" ? submitDiscoveryCall : submitQuickContact;
      submit.mockImplementationOnce(() => pending);
      const { unmount } = render(
        <ContactForm
          calendlyHref="https://calendly.com/invessiv/30min"
          formCopy={copy}
          privacyHref="/privacy"
        />,
      );
      fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
        target: { value: "Example" },
      });
      fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
        target: { value: "example@example.com" },
      });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(
        screen.getByRole("button", {
          name:
            channel === "call" ? copy.callSubmitLabel : copy.emailSubmitLabel,
        }),
      );
      await waitFor(() => expect(submit).toHaveBeenCalledTimes(1));
      unmount();
      trackAnalyticsEvent.mockClear();
      await act(async () => resolve({ ok: true, requestId: "late" }));
      expect(trackAnalyticsEvent).not.toHaveBeenCalled();
    },
  );

  it("still opens Calendly for a saved lead when the form was left during the request", async () => {
    let resolve!: (value: { ok: boolean; requestId: string }) => void;
    submitDiscoveryCall.mockImplementationOnce(
      () =>
        new Promise((res) => {
          resolve = res;
        }),
    );
    const bookingTab = {
      close: vi.fn(),
      location: { replace: vi.fn() },
      opener: {},
    };
    const open = vi
      .spyOn(window, "open")
      .mockReturnValue(bookingTab as unknown as Window);
    const { unmount } = render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
      target: { value: "Example" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
      target: { value: "example@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: copy.callSubmitLabel }));
    await waitFor(() => expect(submitDiscoveryCall).toHaveBeenCalledTimes(1));
    unmount();
    trackAnalyticsEvent.mockClear();
    await act(async () => resolve({ ok: true, requestId: "late" }));
    expect(bookingTab.location.replace).toHaveBeenCalledWith(
      "https://calendly.com/invessiv/30min",
    );
    expect(bookingTab.close).not.toHaveBeenCalled();
    expect(trackAnalyticsEvent).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it.each(["home_contact", "landing_final", "linkedin_final"] as const)(
    "tracks the discovery call funnel for the %s placement",
    async (analyticsPlacement) => {
      render(
        <ContactForm
          analyticsPlacement={analyticsPlacement}
          calendlyHref="https://calendly.com/invessiv/30min"
          formCopy={copy}
          privacyHref="/privacy"
        />,
      );

      const nameInput = screen.getByRole("textbox", { name: /^Name/ });
      fireEvent.input(nameInput, { target: { value: "Mara Kern" } });
      fireEvent.input(nameInput, { target: { value: "Mara Kerner" } });
      fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
        target: { value: "mara@example.com" },
      });
      fireEvent.click(screen.getByRole("checkbox"));
      fireEvent.click(
        screen.getByRole("button", { name: "Weiter zur Terminauswahl" }),
      );

      await waitFor(() =>
        expect(trackAnalyticsEvent).toHaveBeenCalledWith("calendar_opened", {
          placement: analyticsPlacement,
          source: "after_submit",
        }),
      );
      expect(trackAnalyticsEvent.mock.calls.map(([name]) => name)).toEqual([
        "form_started",
        "form_submitted",
        "form_completed",
        "calendar_opened",
      ]);
    },
  );

  it("tracks the first invalid field without start or completion events", async () => {
    render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Weiter zur Terminauswahl" }),
    );

    await waitFor(() =>
      expect(trackAnalyticsEvent).toHaveBeenCalledWith(
        "form_invalid",
        expect.objectContaining({ form: "discovery_call" }),
      ),
    );
    expect(trackAnalyticsEvent.mock.calls.map(([name]) => name)).toEqual([
      "form_submitted",
      "form_invalid",
    ]);
  });

  it("submits the fixed landing-page scope without rendering project chips", async () => {
    render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        origin={ContactSubmissionOrigin.LandingPage}
        privacyHref="/privacy"
        projectScope="landing_page"
        projectScopeLabel="Landingpage"
        showProjectScope={false}
      />,
    );
    expect(screen.queryByRole("group", { name: /Leistungsmodell/ })).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
      target: { value: "Mara Kern" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
      target: { value: "mara@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: "Weiter zur Terminauswahl" }),
    );
    await waitFor(() =>
      expect(submitDiscoveryCall).toHaveBeenCalledWith(
        expect.objectContaining({
          origin: "landing_page",
          projectScope: "landing_page",
        }),
        { submitPath: undefined },
      ),
    );
  });

  it("offers the email fallback as a secondary action next to the call", async () => {
    render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );

    expect(screen.getByText("Doch lieber schreiben?")).toBeTruthy();
    expect(
      screen.getByText("Formular per Mail, Antwort in 24 Stunden."),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Anfrage senden" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Weiter zur Terminauswahl" }),
    ).toBeTruthy();
  });

  it("sends the form as a quick contact and never opens Calendly", async () => {
    render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
      target: { value: "Mara Kern" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
      target: { value: "mara@example.com" },
    });
    fireEvent.click(screen.getByRole("radio", { name: "Kompakte Website" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Nachricht" }), {
      target: { value: "Kurz zum Umfang." },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Anfrage senden" }));

    await waitFor(() =>
      expect(submitQuickContact).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: "Mara Kern",
          email: "mara@example.com",
          kind: "quick_contact",
          // The scope has no column on this channel, so it rides in the message.
          message:
            "Leistungsmodell (optional): Kompakte Website\n\nKurz zum Umfang.",
        }),
        { submitPath: undefined },
      ),
    );
    expect(submitDiscoveryCall).not.toHaveBeenCalled();
  });

  it("keeps the originating page on email submissions", async () => {
    render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        origin={ContactSubmissionOrigin.LandingPage}
        privacyHref="/privacy"
        projectScope="landing_page"
        projectScopeLabel="Landingpage"
        showProjectScope={false}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
      target: { value: "Mara Kern" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
      target: { value: "mara@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Anfrage senden" }));

    await waitFor(() =>
      expect(submitQuickContact).toHaveBeenCalledWith(
        expect.objectContaining({ origin: "landing_page" }),
        { submitPath: undefined },
      ),
    );
  });

  it("keeps consent error ids unique across two forms on one page", () => {
    const { container } = render(
      <>
        <ContactForm
          calendlyHref="https://calendly.com/invessiv/30min"
          formCopy={copy}
          privacyHref="/privacy"
        />
        <ContactForm
          calendlyHref="https://calendly.com/invessiv/30min"
          formCopy={copy}
          privacyHref="/privacy"
        />
      </>,
    );

    const errorIds = [
      ...container.querySelectorAll("input[type='checkbox']"),
    ].map((input) => input.getAttribute("aria-describedby"));

    expect(errorIds).toHaveLength(2);
    expect(errorIds[0]).not.toBe(errorIds[1]);
    expect(new Set(errorIds).size).toBe(2);
  });

  it("hides the bot trap from humans and assistive tech", () => {
    const { container } = render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );

    const honeypot = container.querySelector<HTMLInputElement>(
      'input[name="honeypot"]',
    );
    expect(honeypot).not.toBeNull();
    expect(honeypot?.tabIndex).toBe(-1);
    expect(honeypot?.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("drops bot submissions on the email path without calling the API", async () => {
    const { container } = render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
      target: { value: "Bot" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
      target: { value: "bot@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.change(container.querySelector('input[name="honeypot"]')!, {
      target: { value: "bot-value" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Anfrage senden" }));

    // Silent success: the bot must not learn that it was filtered.
    await waitFor(() =>
      expect(screen.getByText("Anfrage ist da.")).toBeTruthy(),
    );
    expect(submitQuickContact).not.toHaveBeenCalled();
  });

  it("drops bot submissions on the call path without opening Calendly", async () => {
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);
    const { container } = render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
      target: { value: "Bot" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
      target: { value: "bot@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.change(container.querySelector('input[name="honeypot"]')!, {
      target: { value: "bot-value" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Weiter zur Terminauswahl" }),
    );

    await waitFor(() =>
      expect(screen.getByText("Termin wird geöffnet")).toBeTruthy(),
    );
    expect(submitDiscoveryCall).not.toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it("submits no project scope when the optional selection stays empty", async () => {
    render(
      <ContactForm
        calendlyHref="https://calendly.com/invessiv/30min"
        formCopy={copy}
        privacyHref="/privacy"
      />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
      target: { value: "Mara Kern" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
      target: { value: "mara@example.com" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: "Weiter zur Terminauswahl" }),
    );

    await waitFor(() =>
      expect(submitDiscoveryCall).toHaveBeenLastCalledWith(
        expect.objectContaining({ projectScope: undefined }),
        { submitPath: undefined },
      ),
    );
  });

  describe("locale switch", () => {
    const renderHomeContactForm = () =>
      render(
        <ContactForm
          analyticsPlacement="home_contact"
          calendlyHref="https://calendly.com/invessiv/30min"
          formCopy={copy}
          privacyHref="/privacy"
        />,
      );
    const getFormStartedCalls = () =>
      trackAnalyticsEvent.mock.calls.filter(
        ([name]) => name === "form_started",
      );

    afterEach(() => {
      window.history.replaceState({}, "", "/");
    });

    it("does not report form_started again after a started draft survives the locale switch", () => {
      window.history.replaceState({}, "", "/de");
      const { unmount } = renderHomeContactForm();
      fireEvent.input(screen.getByRole("textbox", { name: /^Name/ }), {
        target: { value: "Mara Kern" },
      });
      localeContactDraftService.capture("/en");
      unmount();

      window.history.replaceState({}, "", "/en");
      renderHomeContactForm();
      const nameInput = screen.getByRole<HTMLInputElement>("textbox", {
        name: /^Name/,
      });
      expect(nameInput.value).toBe("Mara Kern");
      fireEvent.input(nameInput, { target: { value: "Mara Kerner" } });

      expect(getFormStartedCalls()).toHaveLength(1);
    });

    it("reports form_started once when an untouched form crosses the locale switch", () => {
      window.history.replaceState({}, "", "/de");
      const { unmount } = renderHomeContactForm();
      localeContactDraftService.capture("/en");
      unmount();

      window.history.replaceState({}, "", "/en");
      renderHomeContactForm();
      fireEvent.input(screen.getByRole("textbox", { name: /^Name/ }), {
        target: { value: "Mara Kern" },
      });

      expect(getFormStartedCalls()).toHaveLength(1);
    });
  });
});
it("falls back from a booking tab closed while the request was pending", async () => {
  let finishSubmit!: (value: { ok: boolean; requestId: string }) => void;
  submitDiscoveryCall.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishSubmit = resolve;
      }),
  );
  const bookingTab = {
    closed: false,
    close: vi.fn(),
    location: { replace: vi.fn() },
    opener: {},
  };
  const open = vi
    .spyOn(window, "open")
    .mockReturnValue(bookingTab as unknown as Window);
  render(
    <ContactForm
      calendlyHref="https://calendly.com/invessiv/30min"
      formCopy={copy}
      privacyHref="/privacy"
    />,
  );
  fireEvent.change(screen.getByRole("textbox", { name: /^Name/ }), {
    target: { value: "Example" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: /^E-Mail/ }), {
    target: { value: "example@example.com" },
  });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: copy.callSubmitLabel }));
  await waitFor(() => expect(submitDiscoveryCall).toHaveBeenCalledTimes(1));
  bookingTab.closed = true;
  await act(async () => finishSubmit({ ok: true, requestId: "review" }));
  expect(bookingTab.location.replace).not.toHaveBeenCalled();
  expect(trackAnalyticsEvent).toHaveBeenCalledWith("calendar_opened", {
    source: "after_submit",
    placement: "home_contact",
  });
  open.mockRestore();
});
