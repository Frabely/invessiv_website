"use client";

import type { RefObject } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import { TabList } from "@invessiv/ui";
import type { ContactOfferKey } from "@invessiv/common/constants/contact/contact-offer-keys";
import { CONTACT_OFFER_KEY } from "@invessiv/common/constants/contact/contact-offer-keys";
import { TabListVariant } from "@invessiv/common/constants/ui/tab-list-variants";
import backdropPhoto from "@/assets/home/services-park-background.jpg";
import { StickyPhotoBackdrop } from "@/components/marketing/shared/sticky-photo-backdrop/sticky-photo-backdrop";
import { EyebrowPill } from "@/components/shared/eyebrow-pill/eyebrow-pill";
import type { ServiceCardCopy } from "@/i18n/dictionaries/marketing/home";
import { PROJECT_OFFER_CHANGE_EVENT } from "@/common/constants/marketing";
import { AnalyticsEventName } from "@/common/constants/analytics/analytics-event-name";
import { AnalyticsOptionGroup } from "@/common/constants/analytics/analytics-option-group";
import { trackAnalyticsEvent } from "@/lib/analytics/track-analytics-event";
import type {
  PrimaryServiceCardData,
  PrimaryServiceKey,
  ServiceOption,
} from "@/common/contracts/marketing";

import { ServicePanel } from "./service-panel/service-panel";
import styles from "./services-section.module.css";

const PRIMARY_SERVICE_ORDER = [
  CONTACT_OFFER_KEY.Landing,
  CONTACT_OFFER_KEY.Upgrade,
  CONTACT_OFFER_KEY.Web,
] as const;
const DEFAULT_SERVICE_KEY = CONTACT_OFFER_KEY.Upgrade;

type ServicesSectionProps = {
  backdropAlt: string;
  deliveryLabel: string;
  detailPageCtaLabel: string;
  id: string;
  kicker: string;
  primaryCtaLabel: string;
  primaryCtaLabels: Record<ContactOfferKey, string>;
  recommendedBadgeLabel: string;
  sectionRef: RefObject<HTMLElement | null>;
  serviceCards: ServiceCardCopy[];
  serviceDetailHrefs?: Partial<Record<ContactOfferKey, string>>;
  serviceOptions: ServiceOption[];
  servicePickerTitle: string;
  title: string;
};

type ServiceChoice = {
  card: PrimaryServiceCardData;
  option: ServiceOption;
};

export function ServicesSection({
  backdropAlt,
  deliveryLabel,
  detailPageCtaLabel,
  id,
  kicker,
  primaryCtaLabel,
  primaryCtaLabels,
  recommendedBadgeLabel,
  sectionRef,
  serviceCards,
  serviceDetailHrefs,
  serviceOptions,
  servicePickerTitle,
  title,
}: ServicesSectionProps) {
  const [selectedServiceKey, setSelectedServiceKey] =
    useState<PrimaryServiceKey>(DEFAULT_SERVICE_KEY);
  const hasChosenServiceRef = useRef(false);

  const choices = useMemo(() => {
    const primaryCards = PRIMARY_SERVICE_ORDER.map((key) =>
      serviceCards.find((card) => card.key === key),
    ).filter((card): card is PrimaryServiceCardData => Boolean(card));

    return serviceOptions.flatMap((option): ServiceChoice[] => {
      const card = primaryCards.find(
        (entry) => entry.key === (option.serviceKey ?? option.key),
      );
      return card ? [{ card, option }] : [];
    });
  }, [serviceCards, serviceOptions]);

  const selectedChoice =
    choices.find((choice) => choice.card.key === selectedServiceKey) ??
    choices[0] ??
    null;

  useEffect(() => {
    if (!selectedChoice || !hasChosenServiceRef.current) {
      return;
    }

    window.dispatchEvent(
      new CustomEvent(PROJECT_OFFER_CHANGE_EVENT, {
        detail: {
          offerKey: selectedChoice.card.key,
          projectGoal: selectedChoice.option.label,
        },
      }),
    );
  }, [selectedChoice]);

  if (!selectedChoice) {
    return null;
  }

  const tabId = (key: PrimaryServiceKey) => `${id}-tab-${key}`;
  const panelId = (key: PrimaryServiceKey) => `${id}-panel-${key}`;

  const selectService = (key: PrimaryServiceKey) => {
    if (key === selectedChoice.card.key) {
      return;
    }

    hasChosenServiceRef.current = true;
    setSelectedServiceKey(key);
    // Tabs also switch by arrow key, so the selection is tracked here instead of through click attributes.
    trackAnalyticsEvent(AnalyticsEventName.OptionSelected, {
      group: AnalyticsOptionGroup.HomeServices,
      option: key,
    });
  };

  return (
    <section className={styles.section} id={id} ref={sectionRef}>
      <StickyPhotoBackdrop
        alt={backdropAlt}
        className={styles.backdrop}
        src={backdropPhoto}
      />

      <header className={styles.header}>
        <EyebrowPill>{kicker}</EyebrowPill>
        <h2 className={styles.sectionTitle}>{title}</h2>
      </header>

      <div className={styles.content}>
        <TabList
          activeValue={selectedChoice.card.key}
          ariaLabel={servicePickerTitle}
          items={choices.map(({ card, option }) => ({
            value: card.key,
            id: tabId(card.key),
            panelId: panelId(card.key),
            label: option.label,
            sublabel: card.title,
          }))}
          onSelectAction={selectService}
          variant={TabListVariant.Prominent}
        />

        {choices.map(({ card, option }) => (
          <ServicePanel
            card={card}
            ctaLabel={primaryCtaLabels[card.key] || primaryCtaLabel}
            ctaProjectGoal={option.label}
            defaultDeliveryLabel={deliveryLabel}
            detailHref={serviceDetailHrefs?.[card.key]}
            detailPageCtaLabel={detailPageCtaLabel}
            id={panelId(card.key)}
            isActive={card.key === selectedChoice.card.key}
            key={card.key}
            recommendedBadgeLabel={recommendedBadgeLabel}
            tabId={tabId(card.key)}
          />
        ))}
      </div>
    </section>
  );
}
