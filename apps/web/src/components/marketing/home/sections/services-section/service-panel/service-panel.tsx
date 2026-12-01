import { AnalyticsCtaId } from "@/common/constants/analytics/analytics-cta-id";
import { AnalyticsEventName } from "@/common/constants/analytics/analytics-event-name";
import { AnalyticsTarget } from "@/common/constants/analytics/analytics-target";
import { analyticsAttributes } from "@/common/patterns/analytics/analytics-properties";
import { PrimaryCtaLink } from "@invessiv/ui";
import { SECTION_HREFS } from "@/config/navigation/home";
import type { PrimaryServiceCardData } from "@/common/contracts/marketing";

import { ServiceActionCta } from "../service-action-cta/service-action-cta";
import { ServiceCardIcon } from "../service-card-icon";
import styles from "./service-panel.module.css";

type ServicePanelProps = {
  card: PrimaryServiceCardData;
  ctaLabel: string;
  ctaProjectGoal: string;
  defaultDeliveryLabel: string;
  detailHref?: string;
  detailPageCtaLabel: string;
  id: string;
  isActive: boolean;
  recommendedBadgeLabel: string;
  tabId: string;
};

export function ServicePanel({
  card,
  ctaLabel,
  ctaProjectGoal,
  defaultDeliveryLabel,
  detailHref,
  detailPageCtaLabel,
  id,
  isActive,
  recommendedBadgeLabel,
  tabId,
}: ServicePanelProps) {
  return (
    <div
      aria-labelledby={tabId}
      className={styles.panel}
      data-card-key={card.key}
      data-service-card="true"
      data-service-variant={isActive ? "active" : undefined}
      hidden={!isActive}
      id={id}
      role="tabpanel"
    >
      <div className={styles.main}>
        <div className={styles.heading}>
          <ServiceCardIcon iconAlt={card.iconAlt} iconSrc={card.iconSrc} />
          <div className={styles.headingText}>
            <p className={styles.eyebrow}>{recommendedBadgeLabel}</p>
            <h3 className={styles.title}>
              <span>
                {card.title}
                <span aria-hidden="true" className={styles.titleDot}>
                  .
                </span>
              </span>
            </h3>
            {card.fit ? <p className={styles.fit}>{card.fit}</p> : null}
          </div>
        </div>

        <div className={styles.summary}>
          {card.description ? (
            <p className={styles.description}>{card.description}</p>
          ) : null}

          <ul className={styles.bulletList}>
            {card.included.slice(0, 4).map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        </div>
      </div>

      <aside className={styles.aside}>
        <div className={styles.timeHeader}>
          <span aria-hidden="true" className={styles.timeIcon}>
            <span className={styles.timeIconImage} />
          </span>
          <div className={styles.timeText}>
            <p className={styles.timeLabel}>
              {card.deliveryLabel ?? defaultDeliveryLabel}
            </p>
            <p className={styles.timeValue}>{card.delivery}</p>
          </div>
        </div>

        <div className={styles.actionRow}>
          <PrimaryCtaLink
            className={styles.primaryCta}
            data-project-goal={ctaProjectGoal}
            data-project-offer={card.key}
            href={SECTION_HREFS.contact}
            {...analyticsAttributes(AnalyticsEventName.CtaClicked, {
              cta: AnalyticsCtaId.HomeServicesSelect,
              target: AnalyticsTarget.ContactForm,
            })}
          >
            {ctaLabel}
          </PrimaryCtaLink>

          {detailHref ? (
            <ServiceActionCta
              href={detailHref}
              {...analyticsAttributes(AnalyticsEventName.CtaClicked, {
                cta: AnalyticsCtaId.HomeServicesDetails,
                target: AnalyticsTarget.LandingPage,
              })}
            >
              {detailPageCtaLabel}
            </ServiceActionCta>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
