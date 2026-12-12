// @vitest-environment jsdom

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LOCALE_SCROLL_RESTORE_STORAGE_KEY } from "@/common/constants/navigation/locale-scroll-restore-storage-key";
import { createLocaleScrollRestoreState } from "@/common/patterns/navigation/locale-scroll-restoration";

import { useLocaleScrollRestoration } from "./use-locale-scroll-restoration";

function LocaleScrollRestorationHarness() {
  useLocaleScrollRestoration("/en");

  return <section id="contact" />;
}

function createRect(top: number): DOMRect {
  return {
    top,
    left: 0,
    right: 0,
    bottom: top,
    width: 0,
    height: 0,
    x: 0,
    y: top,
    toJSON: () => ({}),
  };
}

function storeRestoreState(url: string) {
  window.sessionStorage.setItem(
    LOCALE_SCROLL_RESTORE_STORAGE_KEY,
    createLocaleScrollRestoreState(url, 0, 640),
  );
}

describe("useLocaleScrollRestoration", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    document.documentElement.style.setProperty(
      "--anchor-scroll-offset",
      "120px",
    );
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        return createRect(this.id === "contact" ? 420 : 0);
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("restores the stored scroll position on the target url and clears the state", () => {
    window.history.replaceState({}, "", "/en");
    storeRestoreState("/en");

    render(<LocaleScrollRestorationHarness />);

    expect(window.scrollTo).toHaveBeenCalledWith(0, 640);
    expect(
      window.sessionStorage.getItem(LOCALE_SCROLL_RESTORE_STORAGE_KEY),
    ).toBeNull();
  });

  it("aligns a hash target with the anchor offset instead of the stored position", () => {
    window.history.replaceState({}, "", "/en#contact");
    storeRestoreState("/en");

    render(<LocaleScrollRestorationHarness />);

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 300,
      behavior: "auto",
    });
    expect(window.scrollTo).not.toHaveBeenCalledWith(0, 640);
  });

  it("falls back to the stored position when the hash target is missing", () => {
    window.history.replaceState({}, "", "/en#missing");
    storeRestoreState("/en");

    render(<LocaleScrollRestorationHarness />);

    expect(window.scrollTo).toHaveBeenCalledWith(0, 640);
  });

  it("leaves state for another url untouched", () => {
    window.history.replaceState({}, "", "/en");
    storeRestoreState("/de");

    render(<LocaleScrollRestorationHarness />);

    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(
      window.sessionStorage.getItem(LOCALE_SCROLL_RESTORE_STORAGE_KEY),
    ).toBe('{"url":"/de","x":0,"y":640}');
  });
});
