import Image, { type StaticImageData } from "next/image";

import styles from "./sticky-photo-backdrop.module.css";

type StickyPhotoBackdropProps = {
  alt: string;
  /** Caller class that tunes fade, overlay and focal point via the `--sticky-backdrop-*` properties. */
  className?: string;
  src: StaticImageData;
};

/**
 * Full-bleed photo that stays pinned to the viewport while its section scrolls past.
 * The parent must be positioned and lift its content above the backdrop.
 */
export function StickyPhotoBackdrop({
  alt,
  className,
  src,
}: StickyPhotoBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={
        className ? `${styles.backdrop} ${className}` : styles.backdrop
      }
    >
      <span className={styles.track}>
        <span className={styles.viewport}>
          <Image
            alt={alt}
            className={styles.image}
            fill
            sizes="100vw"
            src={src}
          />
        </span>
      </span>
    </div>
  );
}
