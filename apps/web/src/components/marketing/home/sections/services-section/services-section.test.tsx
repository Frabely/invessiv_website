// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnalyticsEventName } from "@/common/constants/analytics/analytics-event-name";
import { AnalyticsOptionGroup } from "@/common/constants/analytics/analytics-option-group";
import { PROJECT_OFFER_CHANGE_EVENT } from "@/common/constants/marketing";
import { trackAnalyticsEvent } from "@/lib/analytics/track-analytics-event";
import { ServicesSection } from "./services-section";

vi.mock("@/lib/analytics/track-analytics-event", () => ({
  trackAnalyticsEvent: vi.fn(),
}));

const serviceCards = [
  {
    key: "web" as const,
    iconSrc: "/services/coding-icon.svg",
    iconAlt: "Web Icon",
    title: "Business Website",
    description: "Eine umfangreiche Website für mehrere Leistungen.",
    fit: "Relaunches mit mehreren Kernseiten.",
    highlight: "klarer professioneller Auftritt",
    pricingHint: "Individuelles Angebot nach Seitenumfang und Tiefe",
    delivery: "7-14 Tage",
    included: ["Konzept", "UI", "Setup", "Review", "Übergabe"],
    details: ["Zweiter Zusatzhinweis"],
  },
  {
    key: "landing" as const,
    iconSrc: "/services/website-layout-icon.svg",
    iconAlt: "Landing Icon",
    title: "Landingpage",
    description: "Eine fokussierte Seite für ein klares Ziel.",
    fit: "Angebotsseiten mit klarem Conversion-Ziel.",
    highlight: "schnell live & conversion-fokussiert",
    pricingHint: "Angebot nach Ziel, Umfang und Feedbackbedarf",
    delivery: "3-7 Tage",
    included: ["Rahmen", "Mobil klar", "Kontaktweg"],
    details: [
      "Landingpages sind der schnellste Einstieg.",
      "Website und Relaunch bleiben möglich.",
    ],
  },
  {
    key: "upgrade" as const,
    iconSrc: "/services/upgrade-icon.svg",
    iconAlt: "Upgrade Icon",
    title: "Kompakte Website",
    description: "Eine übersichtliche Webpräsenz mit zentralen Inhalten.",
    fit: "Für Seiten mit Potenzial.",
    highlight: "spürbare UX- und Speed-Verbesserung",
    pricingHint: "Angebot nach Ist-Zustand und Eingriffstiefe",
    delivery: "2-5 Tage",
    included: ["Analyse", "UX", "Optimierung", "Review"],
    details: ["Zusatzhinweis"],
  },
  {
    key: "maintenance" as const,
    iconSrc: "/services/customer-service-icon.svg",
    iconAlt: "Support Icon",
    title: "Wartung & Support",
    description: "Pflege und Support.",
    fit: "Für laufende Anpassungen.",
    highlight: "schnelle Hilfe für laufende Themen",
    pricingHint: "Nach Aufwand oder abgestimmtem Betreuungspaket",
    delivery: "ca. 24h",
    deliveryLabel: "Antwortzeit",
    included: ["Bugfixes", "Anpassungen", "Checks"],
  },
];

const serviceOptions = [
  {
    key: "landing_page",
    label: "Ein Angebot gezielt verkaufen",
    serviceKey: "landing",
  },
  {
    key: "compact_website",
    label: "Zeigen, was wir anbieten und wer wir sind",
    serviceKey: "upgrade",
  },
  {
    key: "business_website",
    label: "Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen",
    serviceKey: "web",
  },
];

const servicePickerName =
  "Wähle das Vorhaben, das deinen Plänen am nächsten kommt.";
const ctaLabel = "Kostenloses Erstgespräch anfragen";

function renderSection() {
  return render(
    <ServicesSection
      backdropAlt="Ein Mann telefoniert an einem Bach im herbstlichen Park."
      deliveryLabel="Zeitrahmen"
      detailPageCtaLabel="Ablauf & Kosten ansehen"
      id="services"
      kicker="LEISTUNGEN"
      primaryCtaLabel={ctaLabel}
      primaryCtaLabels={{
        landing: ctaLabel,
        maintenance: ctaLabel,
        process: ctaLabel,
        upgrade: ctaLabel,
        web: ctaLabel,
      }}
      recommendedBadgeLabel="Empfohlen für dich"
      sectionRef={{ current: null }}
      serviceCards={serviceCards}
      serviceDetailHrefs={{
        landing: "/de/services/landing-page",
      }}
      serviceOptions={serviceOptions}
      servicePickerTitle={servicePickerName}
      title="Was hast du mit deiner Website vor?"
    />,
  );
}

function tabName(answer: string, serviceTitle: string) {
  return `${answer} ${serviceTitle}`;
}

describe("ServicesSection", () => {
  afterEach(() => {
    cleanup();
    vi.mocked(trackAnalyticsEvent).mockClear();
  });

  it("answers the question with tabs and shows the compact website by default", () => {
    renderSection();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Was hast du mit deiner Website vor?",
      }),
    ).toBeTruthy();
    const tabs = within(
      screen.getByRole("tablist", { name: servicePickerName }),
    ).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      tabName("Ein Angebot gezielt verkaufen", "Landingpage"),
      tabName("Zeigen, was wir anbieten und wer wir sind", "Kompakte Website"),
      tabName(
        "Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen",
        "Business Website",
      ),
    ]);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual([
      "false",
      "true",
      "false",
    ]);

    const panel = screen.getByRole("tabpanel");
    expect(panel.getAttribute("data-card-key")).toBe("upgrade");
    expect(panel.getAttribute("aria-labelledby")).toBe(tabs[1]?.id);
    expect(tabs[1]?.getAttribute("aria-controls")).toBe(panel.id);
    expect(within(panel).getByText("Empfohlen für dich")).toBeTruthy();
    expect(within(panel).getByText("Für Seiten mit Potenzial.")).toBeTruthy();
    expect(
      within(panel)
        .getByRole("link", { name: ctaLabel })
        .getAttribute("data-project-offer"),
    ).toBe("upgrade");
    expect(within(panel).queryByText(/→/)).toBeNull();
    expect(trackAnalyticsEvent).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("tab", { name: /Ein Angebot gezielt verkaufen/ }),
    );
    expect(
      within(screen.getByRole("tabpanel"))
        .getByRole("link", { name: "Ablauf & Kosten ansehen" })
        .getAttribute("href"),
    ).toBe("/de/services/landing-page");
  });

  it("keeps every web design package in the markup, visible or not", () => {
    const { container } = renderSection();

    const panels = Array.from(
      container.querySelectorAll<HTMLElement>("[role='tabpanel']"),
    );
    expect(panels.map((panel) => panel.dataset.cardKey)).toEqual([
      "landing",
      "upgrade",
      "web",
    ]);
    expect(panels.map((panel) => panel.hidden)).toEqual([true, false, true]);
    expect(
      screen
        .getAllByRole("heading", { level: 3, hidden: true })
        .map((heading) => heading.textContent),
    ).toEqual(["Landingpage.", "Kompakte Website.", "Business Website."]);
    for (const card of serviceCards.filter(
      (entry) => entry.key !== "maintenance",
    )) {
      expect(container.textContent).toContain(card.description);
      expect(container.textContent).toContain(card.fit);
    }
  });

  it("switches the panel, tracks the choice and preselects the contact offer", () => {
    const offerChanges: CustomEvent[] = [];
    const onOfferChange = (event: Event) =>
      offerChanges.push(event as CustomEvent);
    window.addEventListener(PROJECT_OFFER_CHANGE_EVENT, onOfferChange);
    renderSection();
    expect(offerChanges).toHaveLength(0);

    const tab = screen.getByRole("tab", {
      name: tabName(
        "Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen",
        "Business Website",
      ),
    });
    fireEvent.click(tab);
    fireEvent.click(tab);
    window.removeEventListener(PROJECT_OFFER_CHANGE_EVENT, onOfferChange);

    expect(tab.getAttribute("aria-selected")).toBe("true");
    const panel = screen.getByRole("tabpanel");
    expect(panel.getAttribute("data-card-key")).toBe("web");
    expect(
      within(panel).getByRole("link", { name: ctaLabel }).dataset.projectGoal,
    ).toBe("Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen");
    expect(within(panel).queryByText("Ablauf & Kosten ansehen")).toBeNull();
    expect(trackAnalyticsEvent).toHaveBeenCalledTimes(1);
    expect(trackAnalyticsEvent).toHaveBeenCalledWith(
      AnalyticsEventName.OptionSelected,
      { group: AnalyticsOptionGroup.HomeServices, option: "web" },
    );
    expect(offerChanges.map((event) => event.detail)).toEqual([
      {
        offerKey: "web",
        projectGoal:
          "Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen",
      },
    ]);
  });

  it("moves to the next answer with the arrow keys", () => {
    renderSection();

    fireEvent.keyDown(screen.getByRole("tab", { selected: true }), {
      key: "ArrowRight",
    });

    const selected = screen.getByRole("tab", { selected: true });
    expect(selected.textContent).toBe(
      tabName(
        "Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen",
        "Business Website",
      ),
    );
    expect(document.activeElement).toBe(selected);
    expect(screen.getByRole("tabpanel").getAttribute("data-card-key")).toBe(
      "web",
    );
  });

  it("keeps the picker hint accessible only", () => {
    renderSection();

    expect(screen.queryByText(servicePickerName)).toBeNull();
    expect(
      screen.getByRole("tablist", { name: servicePickerName }),
    ).toBeTruthy();
  });

  it("does not render the maintenance or process service", () => {
    const { container } = renderSection();

    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(container.querySelector("[data-card-key='maintenance']")).toBeNull();
    expect(container.querySelector("[data-card-key='process']")).toBeNull();
    expect(container.textContent).not.toContain("Wartung & Support");
  });
});
