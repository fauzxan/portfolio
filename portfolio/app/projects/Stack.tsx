"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./projects.module.css";

/**
 * Tiles stick under the header and the next one slides over the last. Each
 * covered tile gets --covered (0 to 1), which the CSS turns into a small
 * scale and a dim. One rAF-throttled read per scroll; writes are CSS vars only.
 */
export default function Stack({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    const tiles = [...list.children] as HTMLElement[];
    let raf = 0;
    const update = () => {
      raf = 0;
      for (let i = 0; i < tiles.length - 1; i++) {
        const a = tiles[i].getBoundingClientRect();
        const b = tiles[i + 1].getBoundingClientRect();
        const covered = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
        tiles[i].style.setProperty("--covered", covered.toFixed(3));
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <ol ref={ref} className={styles.stack}>
      {children}
    </ol>
  );
}
