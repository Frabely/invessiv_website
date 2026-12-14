import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { SUPPORTED_LOCALES } from "@/config/i18n";
import { SITE_ROUTES } from "@/config/routes";
import { createLocalePathname } from "@/lib/navigation/locale-pathname";
import { config, handleLocaleLessRedirect } from "./proxy";

function createRequest(path: string) {
  return new NextRequest(`https://invessiv.com${path}`);
}

describe("web proxy locale-less redirects", () => {
  it.each([
    ["/", "/de"],
    ["/references", "/de/references"],
    ["/imprint", "/de/imprint"],
    ["/privacy", "/de/privacy"],
    ["/terms", "/de/terms"],
    ["/services/landing-page", "/de/services/landing-page"],
    ["/services/linkedin-post", "/de/services/linkedin-post"],
  ])("redirects %s to %s with a permanent status", (source, target) => {
    const response = handleLocaleLessRedirect(createRequest(source));

    expect(response?.status).toBe(308);
    expect(response?.headers.get("location")).toBe(
      `https://invessiv.com${target}`,
    );
  });

  it("covers every site route so a new page cannot stay unreachable without a locale", () => {
    for (const route of Object.values(SITE_ROUTES)) {
      expect(unstable_doesMiddlewareMatch({ config, url: route })).toBe(true);
      expect(handleLocaleLessRedirect(createRequest(route))?.status).toBe(308);
    }
  });

  it.each(SUPPORTED_LOCALES)("skips all routes for %s", (locale) => {
    for (const route of Object.values(SITE_ROUTES)) {
      const url = createLocalePathname(route, locale);
      expect(unstable_doesMiddlewareMatch({ config, url }), url).toBe(false);
      expect(handleLocaleLessRedirect(createRequest(url))).toBeNull();
    }
  });

  it.each([
    ["/processcss", true],
    ["/details", true],
    ["/styles.css", false],
    ["/_next/static/chunk.js", false],
  ] as const)("matches %s as expected", (url, expected) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(expected);
  });
});
