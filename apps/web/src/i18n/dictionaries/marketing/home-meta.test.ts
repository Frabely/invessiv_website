import { describe, expect, it } from "vitest";

import { getHomeMetaContent } from "./home-meta";

describe("home-meta", () => {
  it("keeps the German homepage metadata brand-first", () => {
    const content = getHomeMetaContent("de");

    expect(content.title).toBe(
      "Invessiv | Moritz Hecht – Webdesign aus Chemnitz",
    );
    expect(content.description).toBe(
      "Moritz Hecht gestaltet Websites für Anwälte, Steuerberater, Notare und kleine B2B-Dienstleister. Persönliches Webdesign aus Chemnitz.",
    );
    expect(content.imageSupportingText).toBe(
      "Für Anwälte, Steuerberater, Notare und kleine B2B-Dienstleister.",
    );
    expect(content.serviceName).toBe("Webdesign und Landingpages aus Chemnitz");
    expect(content.serviceType).toBe(
      "Webdesign, Landingpages und Website-Betreuung",
    );
    expect(content.title.length).toBeLessThanOrEqual(60);
    expect(content.description.length).toBeLessThanOrEqual(160);
  });

  it("keeps the English homepage metadata brand-first", () => {
    const content = getHomeMetaContent("en");

    expect(content.title).toBe(
      "Invessiv | Moritz Hecht – Web Design from Chemnitz",
    );
    expect(content.description).toBe(
      "Moritz Hecht designs websites for lawyers, tax advisers, notaries and small B2B service firms. Personal web design from Chemnitz.",
    );
    expect(content.imageSupportingText).toBe(
      "For lawyers, tax advisers, notaries and small B2B service firms.",
    );
    expect(content.serviceName).toBe(
      "Web design and landing pages from Chemnitz",
    );
    expect(content.serviceType).toBe(
      "Web design, landing pages and website support",
    );
    expect(content.title.length).toBeLessThanOrEqual(60);
    expect(content.description.length).toBeLessThanOrEqual(160);
  });
});
