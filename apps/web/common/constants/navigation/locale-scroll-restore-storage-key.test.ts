import { describe, expect, it } from "vitest";

import { LOCALE_SCROLL_RESTORE_STORAGE_KEY } from "@/common/constants";

describe("LOCALE_SCROLL_RESTORE_STORAGE_KEY", () => {
  it("keeps the session storage key stable", () => {
    expect(LOCALE_SCROLL_RESTORE_STORAGE_KEY).toBe(
      "invessiv-locale-scroll-restore",
    );
  });
});
