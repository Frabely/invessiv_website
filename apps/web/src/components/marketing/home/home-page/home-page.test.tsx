// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "@invessiv/ui";
import { type Locale, SUPPORTED_LOCALES } from "@/config/i18n";

import { HomePage } from "./home-page";

vi.mock(
  "@/components/marketing/home/sections/hero-section/hero-background/hero-background",
  () => ({ HeroBackground: () => null }),
);

function renderHome(locale: Locale = "de") {
  return render(
    <LanguageProvider initialLocale={locale} pathname={null}>
      <HomePage />
    </LanguageProvider>,
  );
}

vi.mock("@/components/marketing/site-header/site-header", () => ({
  SiteHeader: () => <header data-testid="site-header" />,
}));

vi.mock(
  "@/components/marketing/shared/anchor-offset-scroll/anchor-offset-scroll",
  () => ({
    AnchorOffsetScroll: () => null,
  }),
);

vi.mock("@/lib/analytics/track-analytics-event", () => ({
  trackAnalyticsEvent: vi.fn(),
}));

vi.mock("@/hooks/marketing/use-process-journey", () => ({
  useProcessJourney: () => undefined,
}));

vi.mock("@/hooks/marketing/use-services-card-reveal", () => ({
  useServicesCardReveal: () => undefined,
}));

afterEach(() => {
  cleanup();
});

describe("HomePage", () => {
  it.each(SUPPORTED_LOCALES)(
    "uses the heading's words in visible main content in %s",
    (locale) => {
      renderHome(locale);

      const main = within(screen.getByRole("main"));
      const heading = main.getByRole("heading", { level: 1 });
      const words = (value: string) =>
        value.toLocaleLowerCase(locale).match(/\p{L}+/gu) ?? [];
      const prose = main
        .getAllByRole("paragraph")
        .map((paragraph) => paragraph.textContent ?? "")
        .join(" ");

      expect(words(prose)).toEqual(
        expect.arrayContaining(words(heading.textContent ?? "")),
      );
    },
  );
  it.each(SUPPORTED_LOCALES)(
    "provides alt text for all section images in %s",
    (locale) => {
      const { container } = renderHome(locale);
      const images = container.querySelectorAll("img");
      expect(images.length).toBeGreaterThan(0);
      for (const image of images) {
        expect(image).toHaveAttribute("alt", expect.stringMatching(/\S/));
      }
    },
  );

  it("makes the free intro call the primary contact form", () => {
    renderHome();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Lass uns über dein Vorhaben sprechen.",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Kostenloses Erstgespräch anfragen/ }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("combobox", { name: /Passendes Angebot/ }),
    ).toBeNull();
  });

  it("offers the three optional service models without a preselection", () => {
    renderHome();

    const scopeGroup = screen.getByRole("group", { name: /Leistungsmodell/ });
    const scopeOptions = within(scopeGroup).getAllByRole("radio");

    expect(scopeOptions).toHaveLength(3);
    expect(
      scopeOptions.every((option) => !(option as HTMLInputElement).checked),
    ).toBe(true);
  });

  it("renders the hero and all enabled content sections in their configured order", () => {
    renderHome();

    const hero = screen.getByRole("heading", { level: 1 });
    const problemHeading = screen.getByRole("heading", {
      name: "Hast du mindestens eines dieser Probleme?",
    });
    const uspHeading = screen.getByRole("heading", {
      name: "Warum sollte ich ausgerechnet mit dir arbeiten?",
    });
    const servicesHeading = screen.getByRole("heading", {
      name: "Was hast du mit deiner Website vor?",
    });
    const referencesHeading = screen.getByRole("heading", {
      name: "Was entsteht, wenn wir zusammenarbeiten?",
    });

    expect(
      hero.compareDocumentPosition(problemHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      problemHeading.compareDocumentPosition(uspHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      uspHeading.compareDocumentPosition(servicesHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      servicesHeading.compareDocumentPosition(referencesHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
