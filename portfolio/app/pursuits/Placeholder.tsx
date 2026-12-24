import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import { SoundButton } from "../components/SoundToggle";
import styles from "./pursuits.module.css";

/** Stand-in for a click-through until its content exists. Copy is proposed. */
export default function Placeholder({ title }: { title: string }) {
  return (
    <>
      {/* Outside the grid, so the header keeps its fixed position like every other page. */}
      <SiteHeader tools={<SoundButton />} />
      <main className={`${styles.page} ${styles.placeholder}`}>
        <h1 className={styles.panelTitle}>{title}</h1>
        <p className={styles.intro}>Notes are on the way.</p>
        <Link href="/pursuits" className={styles.enter}>
          Back to Intellectual Pursuits
        </Link>
      </main>
    </>
  );
}
