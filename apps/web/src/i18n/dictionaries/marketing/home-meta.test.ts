import { describe, expect, it } from "vitest";

import { getHomeMetaContent } from "./home-meta";

describe("home-meta", () => {
  it("keeps the German homepage metadata brand-first", () => {
    const content = getHomeMetaContent("de");

    expect(content.title).toBe(
      "Invessiv | Webdesign aus Chemnitz von Moritz Hecht",
    );
    expect(content.description).toBe(
      "Webdesign aus Chemnitz für Anwälte, Steuerberater, Notare und B2B-Dienstleister. Bevor du zusagst, bekommst du einen kostenlosen Startseitenentwurf.",
    );
    expect(content.imageSupportingText).toBe(
      "Für Anwälte, Steuerberater, Notare und kleine B2B-Dienstleister.",
    );
    expect(content.serviceName).toBe("Webdesign und Landingpages aus Chemnitz");
    expect(content.serviceType).toBe(
      "Webdesign, Landingpages und Webseiten-Betreuung",
    );
    expect(content.title.length).toBeLessThanOrEqual(60);
    expect(content.description.length).toBeLessThanOrEqual(160);
  });

  it("keeps the English homepage metadata brand-first", () => {
    const content = getHomeMetaContent("en");

    expect(content.title).toBe(
      "Invessiv | Web Design from Chemnitz by Moritz Hecht",
    );
    expect(content.description).toBe(
      "Web design from Chemnitz for lawyers, tax advisers, notaries and small B2B service firms. See a free preview of your homepage before you commit.",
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
