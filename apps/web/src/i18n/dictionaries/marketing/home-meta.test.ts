import { describe, expect, it } from "vitest";

import { getHomeMetaContent } from "./home-meta";

describe("home-meta", () => {
  it("keeps the German homepage metadata brand-first", () => {
    const content = getHomeMetaContent("de");

    expect(content.title).toBe(
      "Invessiv | Moritz Hecht – Webdesign aus Chemnitz",
    );
    expect(content.description).toBe(
      "Webdesign aus Chemnitz für Kanzleien und andere Dienstleister. Potenzielle Mandanten und Kunden sehen, wie du ihnen helfen kannst und wie sie dich erreichen.",
    );
    expect(content.imageSupportingText).toBe(
      "Persönliches Webdesign für Kanzleien und andere Dienstleister.",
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
      "Web design from Chemnitz for law firms, tax practices and other service providers. Show potential clients how you can help and how to get in touch.",
    );
    expect(content.imageSupportingText).toBe(
      "Personal web design for law firms, tax practices and other service providers.",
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
