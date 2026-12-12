// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LanguageProvider, useLanguage } from "@invessiv/ui";

function LocaleProbe() {
  const { locale } = useLanguage();
  return <span data-testid="locale">{locale}</span>;
}

describe("LanguageProvider", () => {
  afterEach(() => {
    cleanup();
  });

  it("prefers the locale from the pathname over the initial locale", () => {
    render(
      <LanguageProvider initialLocale="de" pathname="/en/privacy">
        <LocaleProbe />
      </LanguageProvider>,
    );

    expect(screen.getByTestId("locale").textContent).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });
});
