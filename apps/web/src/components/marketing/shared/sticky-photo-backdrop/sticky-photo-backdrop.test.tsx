// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import photo from "@/assets/home/services-park-background.jpg";
import styles from "./sticky-photo-backdrop.module.css";
import { StickyPhotoBackdrop } from "./sticky-photo-backdrop";

describe("StickyPhotoBackdrop", () => {
  it("stays decorative and keeps the caller class for tuning", () => {
    render(
      <StickyPhotoBackdrop
        alt="Park in autumn"
        className="caller-backdrop"
        src={photo}
      />,
    );

    const backdrop = screen.getByAltText("Park in autumn").closest("div");

    expect(backdrop?.getAttribute("aria-hidden")).toBe("true");
    expect(backdrop?.className).toContain(styles.backdrop);
    expect(backdrop?.className).toContain("caller-backdrop");
  });
});
