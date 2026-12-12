export function getHashHref(href: string | null) {
  if (!href || !href.startsWith("#") || href.length < 2) {
    return null;
  }

  return href;
}

export function getHashTarget(hash: string) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

export function isAnchorTargetCurrent(targetElement: HTMLElement) {
  const { top, bottom } = targetElement.getBoundingClientRect();
  const readingLine = window.innerHeight / 3;

  return top <= readingLine && bottom > readingLine;
}

export function getAnchorScrollTop(
  anchorTop: number,
  currentScrollY: number,
  offset: number,
) {
  return Math.max(0, Math.round(anchorTop + currentScrollY - offset));
}

function parsePixelValue(value: string) {
  const parsedValue = Number.parseFloat(value);

  return Number.isFinite(parsedValue) ? parsedValue : 0;
}

function resolveRootLengthPx(expression: string) {
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";
  probe.style.inset = "0 auto auto 0";
  probe.style.blockSize = "0";
  probe.style.paddingTop = expression;

  document.body.append(probe);
  const resolvedPixels = parsePixelValue(
    window.getComputedStyle(probe).paddingTop,
  );
  probe.remove();

  return resolvedPixels;
}

function getTargetScrollMarginTop(targetElement: HTMLElement) {
  const scrollMarginTop = parsePixelValue(
    window.getComputedStyle(targetElement).scrollMarginTop,
  );

  return scrollMarginTop > 0 ? Math.round(scrollMarginTop) : 0;
}

function getAnchorOffset(targetElement: HTMLElement) {
  const targetScrollMarginTop = getTargetScrollMarginTop(targetElement);
  if (targetScrollMarginTop > 0) {
    return targetScrollMarginTop;
  }

  const rootStyles = window.getComputedStyle(document.documentElement);
  const rawAnchorOffset = rootStyles
    .getPropertyValue("--anchor-scroll-offset")
    .trim();
  const resolvedAnchorOffset =
    resolveRootLengthPx("var(--anchor-scroll-offset)") ||
    (rawAnchorOffset ? resolveRootLengthPx(rawAnchorOffset) : 0) ||
    parsePixelValue(rawAnchorOffset);

  if (resolvedAnchorOffset > 0) {
    return Math.round(resolvedAnchorOffset);
  }

  const headerBottom =
    document.querySelector<HTMLElement>(".site-header")?.getBoundingClientRect()
      .bottom ?? 0;

  return Math.max(0, Math.round(headerBottom));
}

export function scrollToAnchorTarget(
  targetElement: HTMLElement,
  behavior: ScrollBehavior,
) {
  const targetTop = getAnchorScrollTop(
    targetElement.getBoundingClientRect().top,
    window.scrollY,
    getAnchorOffset(targetElement),
  );

  window.scrollTo({
    top: targetTop,
    behavior,
  });
}
