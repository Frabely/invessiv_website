import { AnalyticsArea } from "@/common/constants/analytics/analytics-area";
import Image from "next/image";

import portraitPhoto from "@/assets/home/contact-phone.jpg";
import { CONTACT_CHANNEL_KEYS } from "@/common/constants/contact/contact-channel-keys";
import type { Locale } from "@/config/i18n";
import { ContactIdentity } from "@/components/shared/contact-identity/contact-identity";
import styles from "./contact-portrait-card.module.css";

type ContactPortraitCardProps = {
  imageAlt: string;
  locale: Locale;
};

export function ContactPortraitCard({
  imageAlt,
  locale,
}: ContactPortraitCardProps) {
  return (
    <aside className={styles.card}>
      <div className={styles.frame}>
        <Image
          alt={imageAlt}
          className={styles.image}
          fill
          loading="lazy"
          sizes="(width < 900px) 112px, (width < 1100px) 300px, 320px"
          src={portraitPhoto}
        />
      </div>

      <div className={styles.identity}>
        <ContactIdentity
          analyticsArea={AnalyticsArea.Contact}
          channels={CONTACT_CHANNEL_KEYS}
          locale={locale}
        />
      </div>
    </aside>
  );
}
