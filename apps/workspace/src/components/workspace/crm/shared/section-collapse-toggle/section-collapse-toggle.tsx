"use client";

import type { Ref } from "react";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import styles from "./section-collapse-toggle.module.css";

type SectionCollapseToggleProps = {
  controls: string;
  expanded: boolean;
  labelCollapse: string;
  labelExpand: string;
  onToggleAction: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
  stretched?: boolean;
};

export function SectionCollapseToggle({
  controls,
  expanded,
  labelCollapse,
  labelExpand,
  onToggleAction,
  buttonRef,
  stretched = false,
}: SectionCollapseToggleProps) {
  const label = expanded ? labelCollapse : labelExpand;
  return (
    <button
      ref={buttonRef}
      aria-controls={controls}
      aria-expanded={expanded}
      aria-label={label}
      className={styles.toggle}
      data-expanded={expanded}
      data-stretched={stretched ? "true" : undefined}
      onClick={onToggleAction}
      title={label}
      type="button"
    >
      <FontAwesomeIcon aria-hidden="true" icon={faChevronDown} />
    </button>
  );
}
