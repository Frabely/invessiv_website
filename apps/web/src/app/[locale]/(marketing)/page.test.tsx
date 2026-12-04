// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { getHomeMetaContent } from "@/i18n/dictionaries/marketing/home-meta";
import { generateMetadata } from "./page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("notFound called");
  }),
}));

vi.mock("@/components/marketing/home/home-page/home-page", () => ({
  HomePage: () => <div data-testid="home-page" />,
}));

describe("LocalePage metadata", () => {
  it("uses the German homepage OG image", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ locale: "de" }),
    });

    expect(metadata.alternates?.canonical).toBe("https://www.invessiv.com/de");
    expect(metadata.title).toEqual({
      absolute: "Invessiv | Moritz Hecht – Webdesign aus Chemnitz",
    });
    expect(metadata.description).toBe(getHomeMetaContent("de").description);
    expect(metadata.openGraph?.title).toBe(
      "Invessiv | Moritz Hecht – Webdesign aus Chemnitz",
    );
    expect(metadata.openGraph?.description).toBe(metadata.description);
    expect(metadata.twitter?.title).toBe(
      "Invessiv | Moritz Hecht – Webdesign aus Chemnitz",
    );
    expect(metadata.twitter?.description).toBe(metadata.description);
    expect(metadata.openGraph?.url).toBe("https://www.invessiv.com/de");
    expect(metadata.openGraph?.images).toEqual([
      {
        alt: "Moritz Hecht vor einer Berglandschaft mit der Aussage: Websites, die Vertrauen schaffen und Dir Anfragen bringen.",
        height: 630,
        url: "https://www.invessiv.com/og/home-de.png",
        width: 1200,
      },
    ]);
    expect(metadata.twitter?.images).toEqual([
      {
        alt: "Moritz Hecht vor einer Berglandschaft mit der Aussage: Websites, die Vertrauen schaffen und Dir Anfragen bringen.",
        url: "https://www.invessiv.com/og/home-de.png",
      },
    ]);
  });

  it("uses the English homepage OG image", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ locale: "en" }),
    });

    expect(metadata.description).toBe(getHomeMetaContent("en").description);
    expect(metadata.openGraph?.description).toBe(metadata.description);
    expect(metadata.twitter?.description).toBe(metadata.description);
    expect(metadata.openGraph?.url).toBe("https://www.invessiv.com/en");
    expect(metadata.openGraph?.images).toEqual([
      {
        alt: "Moritz Hecht in front of a mountain landscape with the statement: Websites that build trust and bring you inquiries.",
        height: 630,
        url: "https://www.invessiv.com/og/home-en.png",
        width: 1200,
      },
    ]);
    expect(metadata.twitter?.images).toEqual([
      {
        alt: "Moritz Hecht in front of a mountain landscape with the statement: Websites that build trust and bring you inquiries.",
        url: "https://www.invessiv.com/og/home-en.png",
      },
    ]);
  });
});
