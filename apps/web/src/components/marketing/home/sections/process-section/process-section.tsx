"use client";

import Image from "next/image";
import { useRef } from "react";

import { AnalyticsCtaId } from "@/common/constants/analytics/analytics-cta-id";
import { AnalyticsEventName } from "@/common/constants/analytics/analytics-event-name";
import { AnalyticsTarget } from "@/common/constants/analytics/analytics-target";
import { analyticsAttributes } from "@/common/patterns/analytics/analytics-properties";
import type {
  ProcessCtaCopy,
  ProcessStepCopy,
} from "@/i18n/dictionaries/marketing/home";
import { EyebrowPill } from "@/components/shared/eyebrow-pill/eyebrow-pill";
import { PrimaryCtaLink } from "@invessiv/ui";
import { useProcessJourney } from "@/hooks/marketing/use-process-journey";
import { useProcessJourneyMobile } from "@/hooks/marketing/use-process-journey-mobile";
import backdropPhoto from "@/assets/home/Ueberstunde_Torfgrube_Mittweida_1.jpg";
import styles from "./process-section.module.css";

type ProcessStep = ProcessStepCopy;
type ProcessCta = ProcessCtaCopy;
type ProcessField = { label: string | null; value: string };

type ProcessSectionProps = {
  backdropAlt: string;
  id: string;
  kicker?: string;
  processCta?: ProcessCta;
  processSteps: ProcessStep[];
  title: string;
};

function parseProcessField(field: string | undefined): ProcessField | null {
  if (!field) {
    return null;
  }

  const normalizedField = field.trim();
  if (!normalizedField) {
    return null;
  }

  const separatorIndex = normalizedField.indexOf(":");
  if (separatorIndex <= 0 || separatorIndex >= normalizedField.length - 1) {
    return { label: null, value: normalizedField };
  }

  const label = normalizedField.slice(0, separatorIndex).trim();
  const value = normalizedField.slice(separatorIndex + 1).trim();
  if (!value) {
    return { label: null, value: normalizedField };
  }

  return {
    label: label || null,
    value,
  };
}

export function ProcessSection({
  backdropAlt,
  id,
  kicker,
  processCta,
  processSteps,
  title,
}: ProcessSectionProps) {
  const layoutRef = useRef<HTMLDivElement | null>(null);
  const endCtaRef = useRef<HTMLAnchorElement | null>(null);
  const leaderRef = useRef<HTMLSpanElement | null>(null);
  const maskRef = useRef<SVGMaskElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const stepsRef = useRef<HTMLDivElement | null>(null);
  useProcessJourney({
    layoutRef,
    endCtaRef,
    leaderRef,
    maskRef,
    pathRef,
    stepsRef,
  });
  useProcessJourneyMobile({ endCtaRef, stepsRef });

  return (
    <section className={styles.section} data-process-section="true" id={id}>
      <header className={styles.header}>
        {kicker ? <EyebrowPill>{kicker}</EyebrowPill> : null}
        <h2 className={styles.title}>{title}</h2>
      </header>

      <div
        className={`${styles.layout} ${styles.layoutHasJourneyCtaGate}`}
        ref={layoutRef}
      >
        <div aria-hidden="true" className={styles.backdrop}>
          <span className={styles.backdropTrack}>
            <span className={styles.backdropViewport}>
              <Image
                alt={backdropAlt}
                className={styles.backdropImage}
                fill
                sizes="100vw"
                src={backdropPhoto}
              />
            </span>
          </span>
        </div>
        <svg aria-hidden="true" className={styles.journeySvg} focusable="false">
          <defs>
            <linearGradient
              id="processJourneyGradient"
              x1="0%"
              x2="0%"
              y1="0%"
              y2="100%"
            >
              <stop offset="0%" className={styles.journeyGradientStart} />
              <stop offset="100%" className={styles.journeyGradientEnd} />
            </linearGradient>
            <mask
              id="processJourneyMask"
              maskUnits="userSpaceOnUse"
              ref={maskRef}
            />
          </defs>
          <path
            className={styles.journeyProgress}
            d=""
            mask="url(#processJourneyMask)"
            ref={pathRef}
          />
        </svg>
        <span
          aria-hidden="true"
          className={`${styles.pathPoint} ${styles.pathPointStart}`}
        />
        <span
          aria-hidden="true"
          className={`${styles.pathPoint} ${styles.pathPointLeader}`}
          data-finished="false"
          data-over-card="false"
          ref={leaderRef}
        />
        {processCta ? (
          <PrimaryCtaLink
            className={styles.endCta}
            data-journey-active="false"
            data-journey-visible="false"
            href={processCta.href}
            ref={endCtaRef}
            {...analyticsAttributes(AnalyticsEventName.CtaClicked, {
              cta: AnalyticsCtaId.HomeProcessPrimary,
              target: AnalyticsTarget.ContactForm,
            })}
          >
            {processCta.label}
          </PrimaryCtaLink>
        ) : null}
        <div className={styles.steps} ref={stepsRef} role="list">
          {processSteps.map((step) => {
            const parsedEffort = parseProcessField(step.effort);
            const parsedResult = parseProcessField(step.result);

            return (
              <article
                className={styles.step}
                data-process-step="true"
                key={step.step}
                role="listitem"
              >
                <span aria-hidden="true" className={styles.stepGlow} />
                <div className={styles.stepInner}>
                  <header className={styles.stepTitleRow}>
                    <p className={styles.stepNumber}>{step.step}</p>
                    <h3 className={styles.stepTitle}>{step.title}</h3>
                  </header>

                  {parsedEffort ? (
                    <p className={styles.stepEffort}>
                      {parsedEffort.label ? (
                        <span className={styles.stepEffortLabel}>
                          {parsedEffort.label}
                        </span>
                      ) : null}
                      <span className={styles.stepEffortValue}>
                        {parsedEffort.value}
                      </span>
                    </p>
                  ) : null}

                  {parsedResult ? (
                    <div className={styles.stepResult}>
                      {parsedResult.label ? (
                        <p className={styles.stepResultLabel}>
                          {parsedResult.label}
                        </p>
                      ) : null}
                      <p className={styles.stepResultValue}>
                        {parsedResult.value}
                      </p>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
