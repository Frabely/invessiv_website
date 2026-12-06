import { describe, expect, it } from "vitest";

import { FAQ_SECTION_ID, PRIMARY_NAVIGATION } from "@/config/navigation/home";
import { getSiteHeaderUiContent } from "./site-header-ui";
import { getHomeSections } from "./home";
import { getHomeUiContent } from "./home-ui";

describe("home dictionary", () => {
  it.each(["de", "en"] as const)(
    "keeps the %s footer menu aligned with the primary header navigation",
    (locale) => {
      const footerSection = getHomeSections(locale).find(
        (section) => section.id === "footer",
      );

      if (!footerSection) {
        throw new Error("Expected footer section to be available.");
      }

      const header = getSiteHeaderUiContent(locale);
      const { navColumn } = footerSection;

      expect(navColumn.links.map((link) => link.href)).toEqual(
        PRIMARY_NAVIGATION.map((item) => item.href),
      );
      expect(navColumn.links.map((link) => link.label)).toEqual(
        PRIMARY_NAVIGATION.map((item) => header.labelsByHref[item.href]),
      );
    },
  );

  it.each(["de", "en"] as const)(
    "keeps the %s FAQ focused on the most likely first questions",
    (locale) => {
      const faqSection = getHomeSections(locale).find(
        (section) => section.id === FAQ_SECTION_ID,
      );

      if (!faqSection) {
        throw new Error("Expected FAQ section to be available.");
      }

      const expectedQuestionsByLocale = {
        de: [
          "Wem gehört die Website danach?",
          "Was kostet ein Projekt?",
          "Wie läuft der Projektstart ab?",
        ],
        en: [
          "Who owns the website afterwards?",
          "What does a project cost?",
          "How does project kickoff work?",
        ],
      } as const;

      expect(
        faqSection.qnaItems.slice(0, 3).map((item) => item.question),
      ).toEqual(expectedQuestionsByLocale[locale]);

      expect(faqSection.qnaItems.every((item) => item.link === undefined)).toBe(
        true,
      );
    },
  );

  it("keeps the DE and EN Q&A conversation in sync", () => {
    const getFaqSection = (locale: "de" | "en") => {
      const faqSection = getHomeSections(locale).find(
        (section) => section.id === FAQ_SECTION_ID,
      );

      if (!faqSection) {
        throw new Error("Expected FAQ section to be available.");
      }

      return faqSection;
    };

    const deFaq = getFaqSection("de");
    const enFaq = getFaqSection("en");

    expect(deFaq.qnaItems).toHaveLength(enFaq.qnaItems.length);
    expect(deFaq.qnaItems.map((item) => Boolean(item.link))).toEqual(
      enFaq.qnaItems.map((item) => Boolean(item.link)),
    );

    [deFaq, enFaq].forEach((faqSection) => {
      expect(faqSection.qnaIntro.primary).toMatch(/\S/);
      expect(faqSection.qnaIntro.secondary).toMatch(/\S/);
      expect(faqSection.qnaAvatarAlt).toMatch(/\S/);
      expect(
        faqSection.qnaItems.map((item) => [item.question, item.answer]),
      ).toEqual(
        faqSection.qnaItems.map(() => [
          expect.stringMatching(/\S/),
          expect.stringMatching(/\S/),
        ]),
      );
    });
  });

  it.each(["de", "en"] as const)(
    "keeps the %s landing service card concise because the detail page carries the depth",
    (locale) => {
      const servicesSection = getHomeSections(locale).find(
        (section) => section.id === "services",
      );

      if (!servicesSection) {
        throw new Error("Expected services section to be available.");
      }

      const landingCard = servicesSection.serviceCards.find(
        (card) => card.key === "landing",
      );

      expect(landingCard?.included).toHaveLength(3);
      expect(landingCard?.details).toBeUndefined();
    },
  );

  it.each(["de", "en"] as const)(
    "keeps %s service selection aligned with the primary service order",
    (locale) => {
      const servicesSection = getHomeSections(locale).find(
        (section) => section.id === "services",
      );

      if (!servicesSection) {
        throw new Error("Expected services section to be available.");
      }

      const ui = getHomeUiContent(locale);

      expect(
        ui.servicesIntentOptions.map((option) => option.serviceKey),
      ).toEqual(["landing", "upgrade", "web"]);
      expect(
        servicesSection.serviceCards
          .filter((card) =>
            ui.servicesIntentOptions.some(
              (option) => option.serviceKey === card.key,
            ),
          )
          .map((card) => card.key),
      ).toEqual(["landing", "upgrade", "web"]);
      expect(
        servicesSection.serviceCards.find((card) => card.key === "process"),
      ).toBeUndefined();
      expect(
        servicesSection.serviceCards.find((card) => card.key === "upgrade")
          ?.iconSrc,
      ).toBe("/services/compact-site.svg");
      expect(
        servicesSection.serviceCards.find((card) => card.key === "landing")
          ?.iconSrc,
      ).toBe("/services/landing-page.svg");
      expect(
        servicesSection.serviceCards.find((card) => card.key === "web")
          ?.iconSrc,
      ).toBe("/services/business-website.svg");
    },
  );

  it.each(["de", "en"] as const)(
    "keeps the %s service summaries in the descriptions",
    (locale) => {
      const servicesSection = getHomeSections(locale).find(
        (section) => section.id === "services",
      );

      if (!servicesSection) {
        throw new Error("Expected services section to be available.");
      }

      expect(
        servicesSection.serviceCards.map((card) => [
          card.key,
          card.description,
        ]),
      ).toEqual(
        servicesSection.serviceCards.map((card) => [
          card.key,
          expect.stringMatching(/\S/),
        ]),
      );
      expect(
        servicesSection.serviceCards
          .filter((card) => card.key !== "maintenance")
          .map((card) => card.fit),
      ).toEqual([undefined, undefined, undefined]);
    },
  );

  it.each([
    ["de", ["1–2 Wochen", "2–4 Wochen", "ab 4 Wochen"]],
    ["en", ["1–2 weeks", "2–4 weeks", "from 4 weeks"]],
  ] as const)(
    "keeps the %s package timeframes progressive",
    (locale, timeframes) => {
      const servicesSection = getHomeSections(locale).find(
        (section) => section.id === "services",
      );

      if (!servicesSection) {
        throw new Error("Expected services section to be available.");
      }

      expect(
        ["landing", "upgrade", "web"].map(
          (key) =>
            servicesSection.serviceCards.find((card) => card.key === key)
              ?.delivery,
        ),
      ).toEqual(timeframes);
    },
  );

  it("keeps DE and EN home UI dictionary keys aligned", () => {
    const deKeys = Object.keys(getHomeUiContent("de")).sort();
    const enKeys = Object.keys(getHomeUiContent("en")).sort();

    expect(deKeys).toEqual(enKeys);
  });

  it.each(["de", "en"] as const)(
    "keeps the %s USP chat complete with filled messages",
    (locale) => {
      const uspContent = getHomeUiContent(locale).uspContent;

      expect(uspContent.messages).toHaveLength(5);
      expect(uspContent.introMessage.text).toMatch(/\S/);
      expect(uspContent.messages.map((message) => message.text)).toEqual(
        uspContent.messages.map(() => expect.stringMatching(/\S/)),
      );

      const messageWordCounts = uspContent.messages.map(
        (message) => message.text.trim().split(/\s+/).length,
      );

      expect(Math.max(...messageWordCounts)).toBeLessThanOrEqual(35);
      expect(
        messageWordCounts.reduce((total, wordCount) => total + wordCount, 0),
      ).toBeLessThanOrEqual(190);
    },
  );

  it("keeps the USP chat author sequence aligned between DE and EN", () => {
    const deAuthors = getHomeUiContent("de").uspContent.messages.map(
      (message) => message.author,
    );
    const enAuthors = getHomeUiContent("en").uspContent.messages.map(
      (message) => message.author,
    );

    expect(deAuthors).toEqual([
      "owner",
      "visitor",
      "owner",
      "visitor",
      "owner",
    ]);
    expect(deAuthors).toEqual(enAuthors);
  });

  it.each([
    [
      "de",
      [
        "Webdesign mit echter Softwareentwicklung",
        "technisch sauber umgesetzt",
        "Individuelles Design statt Baukasten",
        "schnelle Ladezeiten",
        "mit deinem Unternehmen wachsen",
        "direkt mit mir",
        "24 Stunden",
        "nach dem Launch",
      ],
    ],
    [
      "en",
      [
        "web design with real software development",
        "under the hood",
        "Custom design instead of a site builder",
        "fast load times",
        "grow with your business",
        "directly with me",
        "24 hours",
        "after launch",
      ],
    ],
  ] as const)("keeps every core USP in the natural %s chat", (locale, usps) => {
    const chatCopy = getHomeUiContent(locale)
      .uspContent.messages.map((message) => message.text)
      .join(" ");

    usps.forEach((usp) => expect(chatCopy).toContain(usp));
  });

  it("positions the hero around personal web design from Chemnitz in both locales", () => {
    const deHero = getHomeSections("de").find(
      (section) => section.id === "hero",
    );
    const enHero = getHomeSections("en").find(
      (section) => section.id === "hero",
    );

    expect(deHero).toEqual({
      id: "hero",
      title: "Websites, die Vertrauen schaffen und Dir Anfragen bringen.",
      description:
        "Ich bin Moritz Hecht und gestalte Websites für Kanzleien und andere Dienstleister. Gemeinsam entwickeln wir einen Auftritt, der zu deiner Arbeit passt und die Menschen anspricht, die du erreichen möchtest.",
    });
    expect(getHomeUiContent("de")).toMatchObject({
      heroPrimaryCta: "Kostenloses Erstgespräch anfragen",
      heroSecondaryCta: "Leistungen ansehen",
      heroTag: "WEBDESIGN AUS CHEMNITZ UND UMGEBUNG",
      heroTrustChips: [
        { iconKey: "directContact", label: "Direkter Ansprechpartner" },
        {
          iconKey: "softwareBackground",
          label: "Softwareentwicklungs-Background",
        },
      ],
      heroVisualAriaLabel:
        "Moritz Hecht, persönlicher Ansprechpartner für Webdesign aus Chemnitz",
    });

    expect(enHero).toEqual({
      id: "hero",
      title: "Websites that build trust and bring you inquiries.",
      description:
        "I’m Moritz Hecht. I design websites for law firms, tax advisers, notaries and other service businesses. Together, we’ll build a site that reflects your work and speaks to the people you want to reach.",
    });
    expect(getHomeUiContent("en")).toMatchObject({
      heroPrimaryCta: "Request a free consultation",
      heroSecondaryCta: "Explore services",
      heroTag: "WEB DESIGN · CHEMNITZ & REGION",
      heroTrustChips: [
        { iconKey: "directContact", label: "Direct point of contact" },
        {
          iconKey: "softwareBackground",
          label: "Software development background",
        },
      ],
      heroVisualAriaLabel:
        "Moritz Hecht, your personal web design contact in Chemnitz",
    });
  });

  it.each(["de", "en"] as const)(
    "keeps the %s references section free of rating and source claims",
    (locale) => {
      const referencesSection = getHomeSections(locale).find(
        (section) => section.id === "references",
      );

      if (!referencesSection) {
        throw new Error("Expected references section to be available.");
      }

      const sectionCopy = referencesSection.references
        .flatMap((reference) =>
          reference.testimonial
            ? [
                reference.testimonial.authorName,
                reference.testimonial.quote,
                reference.testimonial.role,
              ]
            : [],
        )
        .join(" ");

      expect(sectionCopy).not.toContain("★");
      expect(sectionCopy).not.toContain("?");
      expect(sectionCopy.toLowerCase()).not.toContain("google");
    },
  );

  it.each(["de", "en"] as const)(
    "starts every %s process outcome with an uppercase letter",
    (locale) => {
      const processSection = getHomeSections(locale).find(
        (section) => section.id === "process",
      );

      if (!processSection) {
        throw new Error("Expected process section to be available.");
      }

      processSection.processSteps.forEach((step) => {
        const result = step.result.split(":")[1]?.trim() ?? "";
        expect(result).toMatch(/^\p{Lu}/u);
      });
    },
  );

  it("keeps the revised German process effort concrete", () => {
    const processSection = getHomeSections("de").find(
      (section) => section.id === "process",
    );

    if (!processSection) {
      throw new Error("Expected process section to be available.");
    }

    expect(processSection.processSteps.map((step) => step.effort)).toEqual([
      "Aufwand: ca. 15 Min",
      "Aufwand: 60–90 Min",
      "Aufwand: Bilder, Texte & Zugangsdaten übergeben",
      "Aufwand: Keiner – Ich arbeite",
      "Aufwand: Je nach Umfang deiner Änderungswünsche",
      "Aufwand: Ein letzter gemeinsamer Check",
    ]);
  });

  it.each([
    ["de", "Webprojekt für {client} ansehen"],
    ["en", "Explore the website project for {client}"],
  ] as const)(
    "keeps the %s reference entries ordered with detail-link copy",
    (locale, expectedLinkLabel) => {
      const referencesSection = getHomeSections(locale).find(
        (section) => section.id === "references",
      );

      if (!referencesSection) {
        throw new Error("Expected references section to be available.");
      }

      expect(
        referencesSection.references.map((reference) => reference.imageKey),
      ).toEqual(["allmacher", "kolja"]);
      expect(referencesSection.linkLabel).toBe(expectedLinkLabel);
    },
  );
});
