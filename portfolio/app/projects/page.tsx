import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition, type CSSProperties } from "react";
import SiteHeader from "../components/SiteHeader";
import Media from "./Media";
import { PROJECTS } from "./projects";
import { SLIDE } from "./slide";
import Stack from "./Stack";
import styles from "./projects.module.css";
import "./transitions.css";

export const metadata: Metadata = {
  title: "Projects · Fauzaan",
  description: "Things Fauzaan has built: an iOS app, a desktop tool for accountants, and two developer tools.",
};

export default function ProjectsPage() {
  return (
    <main className={styles.page}>
      <div className={styles.headerVeil} aria-hidden="true" />
      <SiteHeader />
      <ViewTransition enter={SLIDE} exit={SLIDE} default="none">
        <div className={styles.wrap}>
          <header className={styles.head}>
            <h1 className={styles.title}>Projects</h1>
          </header>
          <Stack>
            {PROJECTS.map((p, i) => (
              <li key={p.slug} className={styles.tile} style={{ "--i": i } as CSSProperties}>
                <div className={styles.tileText}>
                  <p className={styles.kind}>{p.kind}</p>
                  <h2 className={styles.tileName}>
                    {/* The link's hit area is stretched over the whole tile. */}
                    <Link href={`/projects/${p.slug}`} transitionTypes={["nav-forward"]} className={styles.tileLink}>
                      {p.name}
                    </Link>
                  </h2>
                  <p className={styles.tileLine}>{p.oneLiner}</p>
                  <span className={styles.go} aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
                <ViewTransition name={`media-${p.slug}`} share="morph" default="none">
                  <Media project={p} />
                </ViewTransition>
              </li>
            ))}
          </Stack>
        </div>
      </ViewTransition>
    </main>
  );
}
