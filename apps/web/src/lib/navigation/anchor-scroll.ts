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

export function getAnchorScrollTop(
  anchorTop: number,
  currentScrollY: number,
  offset: number,
) {
  return Math.max(0, Math.round(anchorTop + currentScrollY - offset));
}
