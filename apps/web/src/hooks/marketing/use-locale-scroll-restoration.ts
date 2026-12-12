"use client";

import { useEffect } from "react";

import { LOCALE_SCROLL_RESTORE_STORAGE_KEY } from "@/common/constants/navigation/locale-scroll-restore-storage-key";
import {
  matchesLocaleScrollRestoreState,
  parseLocaleScrollRestoreState,
} from "@/common/patterns/navigation/locale-scroll-restoration";
import {
  getHashTarget,
  scrollToAnchorTarget,
} from "@/lib/navigation/anchor-scroll";

export function useLocaleScrollRestoration(pathname: string | null) {
  useEffect(() => {
    const restoreState = parseLocaleScrollRestoreState(
      window.sessionStorage.getItem(LOCALE_SCROLL_RESTORE_STORAGE_KEY),
    );
    if (!restoreState) {
      return;
    }

    if (!matchesLocaleScrollRestoreState(restoreState, window.location)) {
      return;
    }

    window.sessionStorage.removeItem(LOCALE_SCROLL_RESTORE_STORAGE_KEY);

    const restoreScrollPosition = () => {
      const target = getHashTarget(window.location.hash);
      if (target) {
        scrollToAnchorTarget(target, "auto");
        return;
      }
      window.scrollTo(restoreState.x, restoreState.y);
    };

    restoreScrollPosition();
    window.requestAnimationFrame(restoreScrollPosition);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(restoreScrollPosition);
    });
  }, [pathname]);
}
