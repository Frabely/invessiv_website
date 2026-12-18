"use client";

import { type ReactNode, type Ref, useId, useState } from "react";

import { CollapsibleSectionVariant } from "@/common/constants/crm/collapsible-section-variants";
import { SectionCollapseToggle } from "../section-collapse-toggle/section-collapse-toggle";
import styles from "./collapsible-section.module.css";

type CollapsibleSectionProps = {
  action?: ReactNode;
  after?: ReactNode;
  children?: ReactNode;
  className?: string;
  count?: string;
  defaultExpanded?: boolean;
  description?: string;
  expandOn?: string | null;
  labelCollapse: string;
  labelExpand: string;
  meta?: ReactNode;
  summary?: ReactNode;
  toggleRef?: Ref<HTMLButtonElement>;
  title: string;
  variant?: CollapsibleSectionVariant;
};

export function CollapsibleSection({
  action,
  after,
  children,
  className,
  count,
  defaultExpanded = false,
  description,
  expandOn,
  labelCollapse,
  labelExpand,
  meta,
  summary,
  toggleRef,
  title,
  variant = CollapsibleSectionVariant.Section,
}: CollapsibleSectionProps) {
  const [expansion, setExpansion] = useState({
    expanded: defaultExpanded,
    expandOn,
  });
  const headingId = useId();
  const bodyId = useId();
  if (expansion.expandOn !== expandOn) {
    setExpansion({
      expanded: expandOn ? true : expansion.expanded,
      expandOn,
    });
  }
  const isPanel = variant === CollapsibleSectionVariant.Panel;
  const isCard = variant === CollapsibleSectionVariant.Card;
  const expanded = isPanel || expansion.expanded;

  return (
    <section
      aria-labelledby={headingId}
      className={className ? `${styles.section} ${className}` : styles.section}
      data-variant={variant}
    >
      <header className={styles.header}>
        <h3 className={isPanel ? "sr-only" : undefined} id={headingId}>
          {title}
        </h3>
        {summary ? <div className={styles.summary}>{summary}</div> : null}
        <div className={styles.controls}>
          {count ? <span className={styles.count}>{count}</span> : null}
          {meta}
          {action && !isCard ? (
            <span className={styles.action}>{action}</span>
          ) : null}
          {isPanel ? null : (
            <SectionCollapseToggle
              buttonRef={toggleRef}
              controls={bodyId}
              expanded={expanded}
              labelCollapse={labelCollapse}
              labelExpand={labelExpand}
              onToggleAction={() =>
                setExpansion((current) => ({
                  ...current,
                  expanded: !current.expanded,
                }))
              }
              stretched={isCard}
            />
          )}
        </div>
      </header>
      {expanded ? (
        <div className={styles.body} id={bodyId}>
          {action && isCard ? (
            <div className={styles.cardActions}>{action}</div>
          ) : null}
          {description ? (
            <p className={styles.description}>{description}</p>
          ) : null}
          {children}
        </div>
      ) : null}
      {after}
    </section>
  );
}
