"use client";

import styles from "./form-required-marker.module.css";

type FormRequiredMarkerProps = {
  className?: string;
  decorative?: boolean;
};

export function FormRequiredMarker({
  className,
  decorative,
}: FormRequiredMarkerProps) {
  const markerClassName = className
    ? `${styles.marker} ${className}`
    : styles.marker;

  return decorative ? (
    <span aria-hidden="true" className={markerClassName}>
      *
    </span>
  ) : (
    <strong className={markerClassName}>*</strong>
  );
}
