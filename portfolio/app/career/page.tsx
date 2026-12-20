import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import Work from "./Work";
import styles from "./career.module.css";
import "./transitions.css";

export const metadata: Metadata = {
  title: "Career · Fauzaan",
  description: "Where Fauzaan has worked, and the work he did there.",
};

export default function CareerPage() {
  return (
    <main className={styles.page}>
      {/* Softens whatever scrolls under the header, whatever the page colour. */}
      <div className={styles.headerVeil} aria-hidden="true" />
      <SiteHeader />
      <div className={styles.wrap}>
        <header className={styles.head}>
          <h1 className={styles.title}>Career</h1>
        </header>
        <Work />
      </div>
    </main>
  );
}
