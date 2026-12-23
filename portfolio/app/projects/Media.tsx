import Image from "next/image";
import type { CSSProperties } from "react";
import type { Project } from "./projects";
import styles from "./projects.module.css";

/** The coloured panel with the project's image, or its name when there is no image. */
export default function Media({ project, hero = false }: { project: Project; hero?: boolean }) {
  const { image } = project;
  return (
    <div
      className={styles.media}
      data-hero={hero}
      style={{ "--panel": project.color, "--on-panel": project.onColor } as CSSProperties}
    >
      {image ? (
        <Image
          className={styles.mediaImg}
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          data-fit={image.fit ?? "contain"}
          sizes={hero ? "(max-width: 809px) 92vw, 1040px" : "(max-width: 809px) 88vw, 520px"}
          priority={hero}
        />
      ) : (
        <span className={styles.wordmark} aria-hidden="true">
          {project.name}
        </span>
      )}
    </div>
  );
}
