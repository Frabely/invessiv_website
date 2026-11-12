// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement, type ImgHTMLAttributes } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HomeHeroVideo } from "./home-hero-video";

vi.mock("next/image", () => ({
  default: (
    props: ImgHTMLAttributes<HTMLImageElement> & {
      fill?: boolean;
      priority?: boolean;
      src: string | { src: string };
    },
  ) => {
    const { alt, fill, priority, src, ...imgProps } = props;

    return createElement("img", {
      ...imgProps,
      alt: alt ?? "",
      "data-fill": String(fill),
      "data-priority": String(priority),
      src: typeof src === "string" ? src : src.src,
    });
  },
}));

const VIDEO_QUERY =
  "(min-width: 901px) and (prefers-reduced-motion: no-preference)";
const ALT =
  "Moritz Hecht, persönlicher Ansprechpartner für Webdesign aus Chemnitz";

function mockVideoQuery(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: matches && query === VIDEO_QUERY,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      addListener: vi.fn(),
      dispatchEvent: vi.fn(),
      removeEventListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  });
}

afterEach(() => {
  cleanup();
});

describe("HomeHeroVideo", () => {
  it("always renders the hero photo as first paint and fallback", () => {
    mockVideoQuery(false);
    render(<HomeHeroVideo alt={ALT} />);

    expect(screen.getByRole("img", { name: ALT })).toBeInTheDocument();
  });

  it("skips the video on narrow viewports or with reduced motion", () => {
    mockVideoQuery(false);
    const { container } = render(<HomeHeroVideo alt={ALT} />);

    expect(container.querySelector("video")).toBeNull();
  });

  it("plays the decorative video once on wide viewports", () => {
    mockVideoQuery(true);
    const { container } = render(<HomeHeroVideo alt={ALT} />);
    const video = container.querySelector("video");

    expect(video).not.toBeNull();
    expect(video).toHaveAttribute("aria-hidden", "true");
    expect(video).not.toHaveAttribute("loop");
    expect(video?.muted).toBe(true);
    expect(
      Array.from(container.querySelectorAll("source")).map((source) =>
        source.getAttribute("type"),
      ),
    ).toEqual(["video/webm", "video/mp4"]);
  });

  it("shows the first frame as poster before playback starts", () => {
    mockVideoQuery(true);
    const { container } = render(<HomeHeroVideo alt={ALT} />);

    expect(container.querySelector("video")).toHaveAttribute(
      "poster",
      "/assets/home/hero-start.jpg",
    );
  });
});
