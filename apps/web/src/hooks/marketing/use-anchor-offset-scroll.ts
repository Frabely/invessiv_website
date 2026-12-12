"use client";

import { useEffect } from "react";

import {
  getHashHref,
  getHashTarget,
  scrollToAnchorTarget,
} from "@/lib/navigation/anchor-scroll";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useAnchorOffsetScroll() {
  useEffect(() => {
    const handleAnchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a[href^='#']");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      if (anchor.classList.contains("skip-link")) {
        return;
      }

      const hash = getHashHref(anchor.getAttribute("href"));
      if (!hash) {
        return;
      }

      const anchorTarget = getHashTarget(hash);
      if (!anchorTarget) {
        return;
      }

      event.preventDefault();

      const nextUrl = `${window.location.pathname}${window.location.search}${hash}`;
      if (
        nextUrl !==
        window.location.pathname + window.location.search + window.location.hash
      ) {
        window.history.pushState(null, "", hash);
      }
      scrollToAnchorTarget(
        anchorTarget,
        prefersReducedMotion() ? "auto" : "smooth",
      );
    };

    const alignInitialHash = () => {
      const hash = getHashHref(window.location.hash);
      if (!hash) {
        return;
      }

      window.requestAnimationFrame(() => {
        const target = getHashTarget(hash);
        if (target) scrollToAnchorTarget(target, "auto");
      });
    };

    document.addEventListener("click", handleAnchorClick);
    alignInitialHash();

    return () => {
      document.removeEventListener("click", handleAnchorClick);
    };
  }, []);
}
