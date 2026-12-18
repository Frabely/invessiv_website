import { expect, test } from "@playwright/test";

type LocaleExpectation = {
  detailLinkLabel: string;
  imprintPageTitle: string;
  imprintHref: "/de/imprint" | "/en/imprint";
  heading: string;
  htmlLang: "de" | "en";
  landingServiceHref: "/de/services/landing-page" | "/en/services/landing-page";
  localePath: "/de" | "/en";
  growthChip: string;
  intentChips: string[];
  landingChip: string;
  landingDescription: string;
  landingExamples: string[];
  compactDescription: string;
  compactExamples: string[];
  maintenanceTitle: string;
  navAriaLabel: string;
  privacyPageTitle: string;
  privacyHref: "/de/privacy" | "/en/privacy";
  webExtensions: string[];
  webDescription: string;
  webTitle: string;
  recommendedBadge: string;
  skipLinkLabel: string;
  termsHref: "/de/terms" | "/en/terms";
};

const LOCALE_EXPECTATIONS: LocaleExpectation[] = [
  {
    localePath: "/de",
    htmlLang: "de",
    landingServiceHref: "/de/services/landing-page",
    imprintHref: "/de/imprint",
    imprintPageTitle: "Impressum",
    heading: "Was hast du mit deiner Webseite vor?",
    detailLinkLabel: "Mehr zu Landingpages",
    growthChip:
      "Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen",
    intentChips: [
      "Ein Angebot gezielt verkaufen",
      "Zeigen, was wir anbieten und wer wir sind",
      "Unser Angebot mit maßgeschneiderten Funktionen erlebbar machen",
    ],
    landingChip: "Ein Angebot gezielt verkaufen",
    landingDescription:
      "Eine einzelne Seite für ein Angebot oder eine Kampagne. Besucher finden dort die wichtigsten Infos und können direkt anfragen oder buchen.",
    landingExamples: [
      "Die Vorteile deines Angebots auf einen Blick",
      "Kundenstimmen oder Antworten auf häufige Fragen",
      "Ein Button zur Anfrage oder Buchung",
    ],
    compactDescription:
      "Für Kanzleien und Dienstleister mit mehreren Leistungen. Auf der Startseite und passenden Unterseiten zeigst du, was du anbietest, wer dahintersteht und wie man dich erreicht.",
    compactExamples: [
      "Infos zu deinen Leistungen und Schwerpunkten",
      "Einblicke in dein Unternehmen und dein Team",
      "Kontaktformular oder Infos zur Anfahrt",
    ],
    maintenanceTitle: "Wartung & Support",
    recommendedBadge: "Empfohlen für dich",
    webExtensions: [
      "Bilder und Angebote an einer Stelle aktualisieren",
      "Ein Preisrechner oder eine KI-Hilfe für Fragen zum Angebot",
      "Projektbeispiele und Kundenstimmen, die Vertrauen schaffen",
      "Ein geschützter Bereich für Kunden",
    ],
    webDescription:
      "Für einen größeren Auftritt mit vielen Leistungen, mehreren Standorten oder eigenen Funktionen. Die Webseite hilft Besuchern, das passende Angebot zu finden und direkt anzufragen.",
    navAriaLabel: "Hauptnavigation",
    privacyPageTitle: "Datenschutzerklärung",
    privacyHref: "/de/privacy",
    skipLinkLabel: "Direkt zum Hauptinhalt springen",
    termsHref: "/de/terms",
    webTitle: "Business-Webseite",
  },
  {
    localePath: "/en",
    htmlLang: "en",
    landingServiceHref: "/en/services/landing-page",
    imprintHref: "/en/imprint",
    imprintPageTitle: "Legal Notice",
    heading: "What are you planning for your website?",
    detailLinkLabel: "More about landing pages",
    growthChip: "Bring our offer to life with custom features",
    intentChips: [
      "Sell one offer with clear focus",
      "Show what we offer and who we are",
      "Bring our offer to life with custom features",
    ],
    landingChip: "Sell one offer with clear focus",
    landingDescription:
      "A single page for one offer or campaign. Visitors get the essentials and can ask for more information or book directly.",
    landingExamples: [
      "The benefits of your offer at a glance",
      "Client testimonials or answers to common questions",
      "A button to get in touch or book",
    ],
    compactDescription:
      "For practices and businesses that provide several services. Your homepage and supporting pages show what you offer, who’s behind the business and how visitors can reach you.",
    compactExamples: [
      "Details about your services and specialties",
      "An introduction to your business and team",
      "A contact form or directions",
    ],
    maintenanceTitle: "Maintenance & support",
    recommendedBadge: "Recommended for you",
    webExtensions: [
      "Update images and offers in one place",
      "A price calculator or AI help with questions about your offer",
      "Project examples and client testimonials that build trust",
      "A private area for clients",
    ],
    webDescription:
      "For a larger site with many services, multiple locations or custom features. Visitors can find the right offer and get in touch directly.",
    navAriaLabel: "Primary navigation",
    privacyPageTitle: "Privacy Policy",
    privacyHref: "/en/privacy",
    skipLinkLabel: "Skip to main content",
    termsHref: "/en/terms",
    webTitle: "Business Website",
  },
];

const VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
];

test("root permanently redirects to /de", async ({ request }) => {
  const response = await request.get("/", { maxRedirects: 0 });

  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe("/de");
});

for (const expectations of LOCALE_EXPECTATIONS) {
  const homeImagePath = `/og/home-${expectations.htmlLang}.png`;
  const homeImageUrlPattern = new RegExp(
    `/og/home-${expectations.htmlLang}\\.png$`,
  );

  test(`service CTA labels fit their buttons for ${expectations.localePath}`, async ({
    page,
  }) => {
    await page.goto(expectations.localePath);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const services = page.locator("#services");
    for (const width of [320, 360, 390, 768, 1120, 1280]) {
      await page.setViewportSize({ width, height: 840 });
      for (const name of expectations.intentChips) {
        const option = services.getByRole("tab", { name });
        await option.click();
        await expect(option).toHaveAttribute("aria-selected", "true");
        const fits = await services
          .getByRole("tabpanel")
          .locator("a[data-project-offer]")
          .evaluate((link) => {
            const button = link.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(link);
            const text = range.getBoundingClientRect();
            return (
              (link.getAttribute("data-project-offer") !== "upgrade" ||
                range.getClientRects().length === 1) &&
              button.left >= -1 &&
              button.right <= innerWidth + 1 &&
              text.left >= button.left - 1 &&
              text.right <= button.right + 1 &&
              text.top >= button.top - 1 &&
              text.bottom <= button.bottom + 1
            );
          });
        expect(fits, `${name} at ${width}px`).toBe(true);
      }
    }
  });

  test(`server metadata is correct for ${expectations.localePath}`, async ({
    request,
  }) => {
    const response = await request.get(expectations.localePath);
    const html = await response.text();

    expect(response.ok()).toBeTruthy();
    expect(html).toContain(`lang="${expectations.htmlLang}"`);
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:image"');
    expect(html).toContain(homeImagePath);
    expect(html).toContain('name="description"');
  });

  test(`services section, metadata, and links are correct for ${expectations.localePath}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(expectations.localePath);

    await expect(page.locator("html")).toHaveAttribute(
      "lang",
      expectations.htmlLang,
    );
    await expect(
      page.getByRole("navigation", { name: expectations.navAriaLabel }),
    ).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`${expectations.localePath}$`),
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      homeImageUrlPattern,
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      homeImageUrlPattern,
    );
    await expect(
      page.locator(`#footer a[href="${expectations.imprintHref}"]`).first(),
    ).toBeVisible();
    await expect(
      page.locator(`#footer a[href="${expectations.privacyHref}"]`).first(),
    ).toBeVisible();
    await expect(
      page.locator(`#footer a[href="${expectations.termsHref}"]`).first(),
    ).toBeVisible();

    const servicesSection = page.locator("#services");
    await servicesSection.scrollIntoViewIfNeeded();

    await expect(servicesSection.getByRole("heading", { level: 2 })).toHaveText(
      expectations.heading,
    );
    await expect(
      servicesSection.locator('[data-service-card="true"]'),
    ).toHaveCount(expectations.intentChips.length);
    await expect(servicesSection.getByRole("tabpanel")).toHaveCount(1);
    const compactPanel = servicesSection.locator('[data-card-key="upgrade"]');
    await expect(
      compactPanel.getByText(expectations.compactDescription, { exact: true }),
    ).toBeVisible();
    await expect(compactPanel.getByRole("listitem")).toHaveText(
      expectations.compactExamples,
    );
    await expect(
      servicesSection.locator('[data-card-key="process"]'),
    ).toHaveCount(0);
    const tabs = servicesSection.getByRole("tab");
    await expect(tabs).toHaveCount(expectations.intentChips.length);
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    for (const [index, answer] of expectations.intentChips.entries()) {
      await expect(
        tabs.nth(index).getByText(answer, { exact: true }),
      ).toBeVisible();
    }
    await expect(
      servicesSection.getByText(expectations.maintenanceTitle, { exact: true }),
    ).toHaveCount(0);
    await servicesSection
      .getByRole("tab", { name: expectations.growthChip })
      .click();
    const businessPanel = servicesSection.locator('[data-card-key="web"]');
    await expect(
      businessPanel.getByRole("heading", {
        name: expectations.webTitle,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      businessPanel.getByText(expectations.webDescription, { exact: true }),
    ).toBeVisible();
    await expect(businessPanel.getByRole("listitem")).toHaveText(
      expectations.webExtensions,
    );
    await servicesSection
      .getByRole("tab", { name: expectations.landingChip })
      .click();
    await expect(
      servicesSection.locator('[data-card-key="landing"]'),
    ).toBeVisible();
    await expect(
      servicesSection
        .getByRole("tabpanel")
        .getByText(expectations.recommendedBadge, { exact: true }),
    ).toBeVisible();

    const landingCard = servicesSection
      .locator('[data-card-key="landing"]')
      .first();
    await expect(
      landingCard.getByText(expectations.landingDescription, { exact: true }),
    ).toBeVisible();
    await expect(landingCard.getByRole("listitem")).toHaveText(
      expectations.landingExamples,
    );
    await expect(
      landingCard.getByRole("link", { name: expectations.detailLinkLabel }),
    ).toHaveAttribute("href", expectations.landingServiceHref);

    const missingAnchorTargets = await page.evaluate((localePath) => {
      const uniqueTargets = [
        ...new Set(
          Array.from(
            document.querySelectorAll(
              `a[href^="#"], a[href^="${localePath}#"]`,
            ),
          )
            .map((anchor) => anchor.getAttribute("href"))
            .filter((href): href is string => Boolean(href)),
        ),
      ];

      return uniqueTargets.filter((href) => {
        const target = href.startsWith(localePath)
          ? href.slice(localePath.length)
          : href;
        return Boolean(target) && !document.querySelector(target);
      });
    }, expectations.localePath);

    expect(missingAnchorTargets).toEqual([]);
  });

  test(`skip link, mobile menu, and overflow checks pass for ${expectations.localePath}`, async ({
    page,
  }) => {
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto(expectations.localePath);

      if (viewport.width === 390) {
        await page.keyboard.press("Tab");
        const skipLink = page.locator(".skip-link");
        await expect(skipLink).toBeFocused();
        await expect(skipLink).toHaveText(expectations.skipLinkLabel);
      }

      const pageOverflow = await page.evaluate(() => {
        return {
          bodyScrollWidth: document.body.scrollWidth,
          documentScrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });

      expect(
        Math.max(
          pageOverflow.bodyScrollWidth,
          pageOverflow.documentScrollWidth,
        ),
      ).toBeLessThanOrEqual(pageOverflow.innerWidth + 1);

      if (viewport.width === 390) {
        await page.locator(".site-header__mobile-menu > summary").click();

        const mobileMenu = page.locator(".site-header__mobile-menu[open] ul");
        await expect(mobileMenu).toBeVisible();
        await expect(mobileMenu.getByRole("link").first()).toBeVisible();

        const mobileHeaderLayout = await page.evaluate(() => {
          const header = document.querySelector<HTMLElement>(".site-header");
          const brand = document.querySelector<HTMLElement>(
            ".site-header__brand",
          );
          const menu = document.querySelector<HTMLElement>(
            ".site-header__mobile-menu[open] ul",
          );

          if (!(header && brand && menu)) {
            throw new Error("Expected mobile header, brand, and menu to exist");
          }

          const headerRect = header.getBoundingClientRect();
          const menuRect = menu.getBoundingClientRect();
          const brandStyle = window.getComputedStyle(brand);

          return {
            brandOpacity: Number(brandStyle.opacity),
            brandPointerEvents: brandStyle.pointerEvents,
            headerBottom: Math.round(headerRect.bottom),
            menuTop: Math.round(menuRect.top),
          };
        });

        expect(mobileHeaderLayout.brandOpacity).toBeGreaterThan(0.95);
        expect(mobileHeaderLayout.brandPointerEvents).not.toBe("none");
        expect(mobileHeaderLayout.menuTop).toBeGreaterThanOrEqual(
          mobileHeaderLayout.headerBottom,
        );

        const menuOverflow = await mobileMenu.evaluate((menu) => ({
          clientWidth: menu.clientWidth,
          scrollWidth: menu.scrollWidth,
        }));

        expect(menuOverflow.scrollWidth).toBeLessThanOrEqual(
          menuOverflow.clientWidth + 1,
        );

        await mobileMenu.getByRole("link").first().click();
        await expect(
          page.locator(".site-header__mobile-menu[open] ul"),
        ).toHaveCount(0);
      }
    }
  });

  test(`legal pages keep skip link targets, links, and mobile overflow stable for ${expectations.localePath}`, async ({
    page,
  }) => {
    const legalPages = [
      {
        href: expectations.imprintHref,
        title: expectations.imprintPageTitle,
      },
      {
        href: expectations.privacyHref,
        title: expectations.privacyPageTitle,
      },
    ];

    for (const legalPage of legalPages) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(legalPage.href);

      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        expectations.htmlLang,
      );
      await expect(page.locator("h1")).toHaveText(legalPage.title);
      await expect(page.locator("#main-content")).toBeVisible();
      await expect(
        page.locator(`#footer a[href="${expectations.imprintHref}"]`).first(),
      ).toBeVisible();
      await expect(
        page.locator(`#footer a[href="${expectations.privacyHref}"]`).first(),
      ).toBeVisible();
      await expect(
        page.locator(`#footer a[href="${expectations.termsHref}"]`).first(),
      ).toBeVisible();

      await page.keyboard.press("Tab");
      const skipLink = page.locator(".skip-link");
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toHaveText(expectations.skipLinkLabel);
      await skipLink.press("Enter");
      await expect(page.locator("#main-content")).toBeFocused();

      await page.locator(".site-header__mobile-menu > summary").click();
      const mobileMenu = page.locator(".site-header__mobile-menu[open] ul");
      await expect(mobileMenu).toBeVisible();
      await expect(mobileMenu.getByRole("link").first()).toBeVisible();

      const pageOverflow = await page.evaluate(() => ({
        bodyScrollWidth: document.body.scrollWidth,
        documentScrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(
        Math.max(
          pageOverflow.bodyScrollWidth,
          pageOverflow.documentScrollWidth,
        ),
      ).toBeLessThanOrEqual(pageOverflow.innerWidth + 1);
    }
  });
}
