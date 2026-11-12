"use client";

import { useMediaQuery } from "@/hooks/marketing/use-media-query";
import { HomeHeroPhoto } from "../home-hero-photo/home-hero-photo";
import styles from "./home-hero-video.module.css";

const VIDEO_MEDIA_QUERY =
  "(min-width: 901px) and (prefers-reduced-motion: no-preference)";
const VIDEO_POSTER = "/assets/home/hero-start.jpg";
const VIDEO_SOURCES = [
  { src: "/assets/home/hero.webm", type: "video/webm" },
  { src: "/assets/home/hero.mp4", type: "video/mp4" },
] as const;

type HomeHeroVideoProps = {
  alt: string;
};

/**
 * The video's last frame is the still, so the still covers mobile and reduced
 * motion while desktop starts on the poster and settles on the same image.
 */
export function HomeHeroVideo({ alt }: HomeHeroVideoProps) {
  const usesVideo = useMediaQuery(VIDEO_MEDIA_QUERY);

  return (
    <div className={styles.root}>
      <div className={styles.still}>
        <HomeHeroPhoto alt={alt} />
      </div>
      {usesVideo ? (
        <video
          aria-hidden="true"
          autoPlay
          className={styles.video}
          disablePictureInPicture
          disableRemotePlayback
          muted
          playsInline
          poster={VIDEO_POSTER}
          preload="auto"
        >
          {VIDEO_SOURCES.map((source) => (
            <source key={source.src} src={source.src} type={source.type} />
          ))}
        </video>
      ) : null}
    </div>
  );
}
