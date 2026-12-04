"use client";

import { FormRequiredMarker } from "../form-required-marker/form-required-marker";

type FormFieldLabelProps = {
  className?: string;
  decorativeRequiredMarker?: boolean;
  label: string;
  required?: boolean;
};

export function FormFieldLabel({
  className,
  decorativeRequiredMarker,
  label,
  required = false,
}: FormFieldLabelProps) {
  return (
    <span className={className}>
      {label}
      {required ? (
        <>
          {" "}
          <FormRequiredMarker decorative={decorativeRequiredMarker} />
        </>
      ) : null}
    </span>
  );
}
