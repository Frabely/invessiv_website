// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";

import {
  getAnchorScrollTop,
  getHashHref,
  getHashTarget,
} from "./anchor-scroll";

describe("anchor-scroll", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("keeps valid hash hrefs", () => {
    expect(getHashHref("#contact")).toBe("#contact");
    expect(getHashHref("#process")).toBe("#process");
  });

  it("rejects invalid hash hrefs", () => {
    expect(getHashHref(null)).toBeNull();
    expect(getHashHref("")).toBeNull();
    expect(getHashHref("#")).toBeNull();
    expect(getHashHref("/de#contact")).toBeNull();
  });

  it("calculates a non-negative anchor scroll position", () => {
    expect(getAnchorScrollTop(460, 220, 128)).toBe(552);
    expect(getAnchorScrollTop(40, 0, 128)).toBe(0);
  });

  it("resolves encoded ids and ignores malformed hashes", () => {
    const section = document.createElement("section");
    section.id = "über-uns";
    document.body.append(section);

    expect(getHashTarget("#%C3%BCber-uns")).toBe(section);
    expect(getHashTarget("#%E0%A4%A")).toBeNull();
    expect(getHashTarget("#")).toBeNull();
  });
});
