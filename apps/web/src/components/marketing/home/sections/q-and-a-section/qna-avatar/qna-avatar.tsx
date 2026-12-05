import Image from "next/image";

import askingPhoto from "@/assets/home/questions-person.jpg";
import profilePhoto from "@/assets/home/profile-image.jpeg";
import styles from "./qna-avatar.module.css";

type QnaAvatarProps = {
  ownerAlt: string;
  visitorAlt: string;
};

/**
 * The circle carries the asking visitor by default and only turns into the
 * portrait while the desktop stage plays its opening question.
 */
export function QnaAvatar({ ownerAlt, visitorAlt }: QnaAvatarProps) {
  return (
    <div className={styles.frame}>
      <Image
        alt={visitorAlt}
        className={`${styles.image} ${styles.asking}`}
        height={1200}
        sizes="(max-width: 959px) 11rem, 18rem"
        src={askingPhoto}
        width={1200}
      />
      <Image
        alt={ownerAlt}
        className={`${styles.image} ${styles.owner}`}
        height={1000}
        sizes="(max-width: 959px) 11rem, 18rem"
        src={profilePhoto}
        width={1000}
      />
    </div>
  );
}
