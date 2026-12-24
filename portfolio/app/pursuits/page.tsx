import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import SiteHeader from "../components/SiteHeader";
import { SoundButton } from "../components/SoundToggle";
import Mind from "./Mind";
import styles from "./pursuits.module.css";

export const metadata: Metadata = {
  title: "Intellectual Pursuits · Fauzaan",
  description: "What is enlightening Fauzaan now, and what already has.",
};

/** Overlays revealed in turn as the tunnel opens. Link labels are proposed. */
const PANELS = [
  { id: "now", title: "What’s enlightening me now", href: "/pursuits/now" },
  { id: "past", title: "What I’ve been enlightened by", href: "/pursuits/past" },
];

export default function PursuitsPage() {
  return (
    <>
      <SiteHeader tools={<SoundButton />} />
      <Mind>
        <section className={styles.hero}>
          <h1 className={styles.title}>Intellectual Pursuits</h1>
          <p className={styles.intro}>More than just an engineer, scroll to dive into my mind</p>
        </section>

        <div className={styles.passage} aria-hidden="true" />

        {PANELS.map((panel, i) => (
          <Fragment key={panel.id}>
            {i > 0 && <div className={styles.between} aria-hidden="true" />}
            <section id={panel.id} className={styles.panel} data-panel="" aria-labelledby={`${panel.id}-title`}>
              <div className={styles.panelBody}>
                <h2 id={`${panel.id}-title`} className={styles.panelTitle}>
                  {panel.title}
                </h2>
                <Link href={panel.href} className={styles.enter}>
                  Step inside
                  <span className={styles.srOnly}>: {panel.title}</span>
                </Link>
              </div>
            </section>
          </Fragment>
        ))}

        <p className={styles.credit}>
          Hands from{" "}
          <a href="https://the-illusion-of-separateness.netlify.app/">The Illusion of Separateness</a>
        </p>
      </Mind>
    </>
  );
}
