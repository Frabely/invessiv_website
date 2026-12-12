export type LocaleScrollRestoreState = {
  /** Pathname plus search of the page the scroll position belongs to. */
  url: string;
  /** Horizontal scroll position in CSS pixels. */
  x: number;
  /** Vertical scroll position in CSS pixels. */
  y: number;
};
