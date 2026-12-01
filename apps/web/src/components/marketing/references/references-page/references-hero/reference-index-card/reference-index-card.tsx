import { AnalyticsEventName } from "@/common/constants/analytics/analytics-event-name";
import { AnalyticsTarget } from "@/common/constants/analytics/analytics-target";
import { analyticsAttributes } from "@/common/patterns/analytics/analytics-properties";
import type { ReferenceImageKey } from "@/common/constants/marketing/reference-image-key";
import { REFERENCE_SECTION_IDS } from "@/common/constants/marketing/reference-section-ids";
import type { ReferenceShotContent } from "@/common/contracts/marketing/reference-shot";
import { ReferenceCollage } from "@/components/marketing/shared/reference-collage/reference-collage";
import styles from "./reference-index-card.module.css";

type ReferenceIndexCardProps = {
  clientName: string;
  imageKey: ReferenceImageKey;
  industry: string;
  priority: boolean;
  shots: ReferenceShotContent[];
};

const COLLAGE_IMAGE_SIZES = "(max-width: 899px) 70vw, 320px";

export function ReferenceIndexCard({
  clientName,
  imageKey,
  industry,
  priority,
  shots,
}: ReferenceIndexCardProps) {
  const labelId = `reference-index-label-${imageKey}`;
  return (
    <a
      aria-labelledby={labelId}
      className={styles.card}
      href={`#${REFERENCE_SECTION_IDS[imageKey]}`}
      {...analyticsAttributes(AnalyticsEventName.ReferenceOpened, {
        project: imageKey,
        target: AnalyticsTarget.References,
      })}
    >
      <ReferenceCollage
        imageKey={imageKey}
        priority={priority}
        shots={shots}
        sizes={COLLAGE_IMAGE_SIZES}
      />
      <span className={styles.copy} id={labelId}>
        <span className={styles.name}>{clientName}</span>
        <span className={styles.industry}>{industry}</span>
      </span>
    </a>
  );
}
