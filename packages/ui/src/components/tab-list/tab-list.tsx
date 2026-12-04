"use client";

import { type KeyboardEvent, type ReactNode, useRef } from "react";
import { TabListVariant } from "@invessiv/common/constants/ui/tab-list-variants";
import { useMediaQuery } from "../../hooks/use-media-query";
import styles from "./tab-list.module.css";

type TabListProps<Value extends string> = {
  activeValue: Value;
  ariaLabel: string;
  className?: string;
  /** Locks tab navigation while the current panel finishes an operation. */
  disabled?: boolean;
  items: readonly {
    value: Value;
    id: string;
    panelId: string;
    label: ReactNode;
    /** Second, smaller line under the label; part of the tab's accessible name. */
    sublabel?: ReactNode;
    accessibleName?: string;
    descriptionId?: string;
    invalid?: boolean;
    title?: string;
  }[];
  onSelectAction: (value: Value) => void;
  /** Prominent: equal-width tabs with wrapping labels that stack on narrow screens. */
  variant?: TabListVariant;
};

export function TabList<Value extends string>({
  activeValue,
  ariaLabel,
  className,
  disabled = false,
  items,
  onSelectAction,
  variant = TabListVariant.Default,
}: TabListProps<Value>) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Mirrors the 760px layout breakpoint in tab-list.module.css.
  const isVertical = useMediaQuery(
    variant === TabListVariant.Prominent ? "(width < 760px)" : null,
  );
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.value === activeValue),
  );

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || items.length < 2) return;
    let nextIndex: number | null = null;
    if (event.key === (isVertical ? "ArrowDown" : "ArrowRight"))
      nextIndex = (activeIndex + 1) % items.length;
    if (event.key === (isVertical ? "ArrowUp" : "ArrowLeft"))
      nextIndex = (activeIndex - 1 + items.length) % items.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = items.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const next = items[nextIndex];
    if (!next) return;
    onSelectAction(next.value);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div
      aria-label={ariaLabel}
      aria-orientation={isVertical ? "vertical" : "horizontal"}
      className={className ? `${styles.list} ${className}` : styles.list}
      data-variant={variant}
      role="tablist"
    >
      {items.map((item, index) => {
        const selected = index === activeIndex;
        return (
          <button
            aria-controls={item.panelId}
            aria-describedby={item.descriptionId}
            aria-label={item.accessibleName}
            aria-selected={selected}
            className={styles.tab}
            data-invalid={item.invalid || undefined}
            disabled={disabled}
            id={item.id}
            key={item.value}
            onClick={() => onSelectAction(item.value)}
            onKeyDown={handleKeyDown}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            role="tab"
            tabIndex={selected ? 0 : -1}
            title={item.title}
            type="button"
          >
            {item.sublabel === undefined ? (
              item.label
            ) : (
              <>
                <span className={styles.label}>{item.label}</span>{" "}
                <span className={styles.sublabel}>{item.sublabel}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
