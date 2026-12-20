"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { COUNTRIES } from "./countries";
import type { Engine } from "./engine";
import styles from "./travels.module.css";

const N = COUNTRIES.length;
const PLACE_COUNT = COUNTRIES.reduce((n, c) => n + c.places.length, 0);
const indexFromHash = () => {
  const slug = decodeURIComponent(window.location.hash.slice(1));
  const i = COUNTRIES.findIndex((c) => c.slug === slug);
  return i < 0 ? 0 : i;
};

export default function TravelMap() {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [landed, setLanded] = useState(-1);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Engine: three.js is loaded only on this page, after first paint.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = indexFromHash();
    import("./engine").then(({ createEngine }) => {
      if (cancelled) return;
      try {
        engineRef.current = createEngine(host, {
          reduce,
          onLanded: setLanded,
          onError: (e) => {
            console.error("Travel map:", e);
            setFailed(true);
          },
        });
      } catch (e) {
        console.error("Travel map:", e);
        setFailed(true);
        return;
      }
      setIndex(start);
      setReady(true);
      engineRef.current.show(start);
    });
    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Hand the label nodes to the engine once they mount for a landed country.
  useEffect(() => {
    engineRef.current?.setLabels(labelRefs.current);
  }, [landed]);

  const go = (i: number) => {
    const next = (i + N) % N;
    if (next === index) return;
    setIndex(next);
    setLanded(-1);
    engineRef.current?.show(next);
    history.replaceState(null, "", `#${COUNTRIES[next].slug}`);
  };

  // Arrow keys step through countries, unless focus is in a field or the list.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [popover]")) return;
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const country = COUNTRIES[index];
  const shown = landed === index ? country : null;

  return (
    <>
      <div ref={hostRef} className={styles.terrain} data-ready={ready} aria-hidden="true" />

      <div className={styles.labels} aria-hidden="true">
        {shown?.places.map((p, k) => (
          <div
            key={`${shown.id}-${p.name}`}
            ref={(el) => {
              labelRefs.current[k] = el;
            }}
            className={styles.place}
            style={{ "--i": k } as CSSProperties}
            data-tagged={Boolean(p.tag)}
          >
            <span className={styles.dot} />
            <span className={styles.placeName} data-name>
              {p.name}
              {p.tag && <em>{p.tag}</em>}
            </span>
          </div>
        ))}
      </div>

      <section className={styles.switcher} aria-label="Countries">
        <div className={styles.now}>
          <h2 key={country.id} className={styles.country}>
            {country.name}
          </h2>
          <p className={styles.meta}>
            {index + 1} of {N}
            <span aria-hidden="true"> · </span>
            {country.places.length === 1 ? "1 place" : `${country.places.length} places`}
          </p>
        </div>
        <div className={styles.controls}>
          <button type="button" className={styles.step} onClick={() => go(index - 1)} aria-label={`Previous: ${COUNTRIES[(index - 1 + N) % N].name}`}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
          </button>
          <button type="button" className={styles.step} onClick={() => go(index + 1)} aria-label={`Next: ${COUNTRIES[(index + 1) % N].name}`}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
          </button>
          <button type="button" className={styles.all} popoverTarget="country-list">
            All {N}
          </button>
        </div>
        <p className={styles.hint} aria-hidden="true">
          <span className={styles.mouse}>Drag to turn · Scroll to zoom · ← → to travel</span>
          <span className={styles.touch}>Drag to turn · Pinch to zoom</span>
        </p>
        {/* Screen readers get the places as text; the map labels are visual only. */}
        <p className={styles.srOnly} aria-live="polite">
          {country.name}: {country.places.map((p) => p.name + (p.tag ? ` (${p.tag})` : "")).join(", ")}.
        </p>
      </section>

      <div id="country-list" popover="auto" className={styles.list}>
        <p className={styles.listHead}>
          {N} countries, {PLACE_COUNT} places
        </p>
        <ul>
          {COUNTRIES.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                popoverTarget="country-list"
                popoverTargetAction="hide"
                aria-current={i === index ? "true" : undefined}
                onClick={() => go(i)}
              >
                <span>{c.name}</span>
                <span className={styles.count}>{c.places.length}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className={styles.credit}>
          Borders: Natural Earth. Elevation: Terrain Tiles (Mapzen, AWS Open Data: SRTM, GMTED, ETOPO1 and others).
        </p>
      </div>

      {failed && (
        <p className={styles.fallback} role="status">
          The 3D map couldn&apos;t load on this device.
        </p>
      )}
    </>
  );
}
