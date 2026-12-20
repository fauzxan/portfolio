import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import SoundToggle from "../components/SoundToggle";
import TravelMap from "./TravelMap";
import styles from "./travels.module.css";

export const metadata: Metadata = {
  title: "Travels · Fauzaan",
  description: "Twenty-four countries, drawn as contour maps, with the places Fauzaan has been.",
};

export default function TravelsPage() {
  return (
    <main className={styles.page}>
      <SiteHeader tools={<SoundToggle src="/audio/mos-twinkles.mp3" />} />
      <TravelMap />
      <div className={styles.copy}>
        <h1 className={styles.title}>Travel philosophy</h1>
        {/* Proposed line: replace with the owner's own words. */}
        <p className={styles.line}>Go slowly, stay curious, and leave every place knowing it a little better than when I arrived.</p>
      </div>
    </main>
  );
}
