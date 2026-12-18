import styles from "./eyebrow-pill.module.css";

type EyebrowPillVariant = "default" | "subtle";

type EyebrowPillElement = "p" | "span";

type EyebrowPillProps = {
  as?: EyebrowPillElement;
  children: string;
  className?: string;
  variant?: EyebrowPillVariant;
};

export function EyebrowPill({
  as: Element = "p",
  children,
  className,
  variant = "default",
}: EyebrowPillProps) {
  return (
    <Element
      className={[styles.root, styles[variant], className]
        .filter(Boolean)
        .join(" ")}
    >
      <span aria-hidden="true" className={styles.arc} />
      <span>{children}</span>
    </Element>
  );
}
