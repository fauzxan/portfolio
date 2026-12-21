"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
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

/** Where the essay sends the map: a country slug and, optionally, one of its places. */
type Focus = { slug: string; place: string | null };

/**
 * The map stays pinned while the essay (children) scrolls over it. Each
 * `[data-country]` element in the essay flies the map to that country once it
 * crosses the middle of the screen; scrolling back above the essay restores
 * the country the visitor was looking at.
 */
export default function TravelMap({
  intro,
  children,
}: {
  intro: ReactNode;
  children: ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [landed, setLanded] = useState(-1);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reading, setReading] = useState(false);
  const [underHeader, setUnderHeader] = useState(false);
  const [after, setAfter] = useState(false);
  const [focus, setFocus] = useState<Focus | null>(null);
  const essayRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  // Engine: three.js is loaded only on this page, after first paint.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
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

  // While reading on a wide screen, slide the map right so it clears the essay column.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 810px)").matches;
    engineRef.current?.setShift(reading && wide ? 0.22 : 0);
  }, [reading, ready]);

  // Hand the label nodes to the engine once they mount for a landed country.
  useEffect(() => {
    engineRef.current?.setLabels(labelRefs.current);
  }, [landed]);

  const go = (i: number, { fromEssay = false } = {}) => {
    const next = (i + N) % N;
    if (!fromEssay) setFocus(null);
    if (next === indexRef.current) return;
    indexRef.current = next;
    setIndex(next);
    setLanded(-1);
    engineRef.current?.show(next);
    if (!fromEssay) history.replaceState(null, "", `#${COUNTRIES[next].slug}`);
  };
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  // Scroll story: dim the map while the essay is on screen and follow the
  // places it names. One rAF-throttled read per scroll; no layout writes.
  useEffect(() => {
    const essay = essayRef.current;
    if (!essay) return;
    const anchors = [...essay.querySelectorAll<HTMLElement>("[data-country]")];
    const article = essay.querySelector("article") ?? essay;
    let before: number | null = null; // country shown before the essay took over
    let active: HTMLElement | null = null;
    let raf = 0;
    let lastSwitch = 0;
    let hold = 0;
    // Jordan and Siargao sit a line apart, so each stop holds the map long
    // enough to land before the next one takes over.
    const HOLD_MS = 1400;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const box = article.getBoundingClientRect();
      setReading(box.top < vh * 0.7 && box.bottom > vh * 0.5);
      setUnderHeader(box.top < 112 && box.bottom > 48);
      setAfter(box.bottom <= vh * 0.5);
      let hit: HTMLElement | null = null;
      for (const a of anchors)
        if (a.getBoundingClientRect().top < vh * 0.55) hit = a;
      if (hit === active) return;
      const wait = lastSwitch + HOLD_MS - performance.now();
      if (hit && active && wait > 0) {
        clearTimeout(hold);
        hold = window.setTimeout(onScroll, wait);
        return;
      }
      lastSwitch = performance.now();
      active = hit;
      if (hit) {
        if (before === null) before = indexRef.current;
        const slug = hit.dataset.country!;
        const i = COUNTRIES.findIndex((c) => c.slug === slug);
        if (i >= 0) goRef.current(i, { fromEssay: true });
        setFocus({ slug, place: hit.dataset.place ?? null });
      } else if (before !== null) {
        goRef.current(before, { fromEssay: true });
        before = null;
        setFocus(null);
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
      clearTimeout(hold);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Arrow keys step through countries, unless focus is in a field or the list.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || reading)
        return;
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
  const focusPlace = focus && focus.slug === country.slug ? focus.place : null;

  return (
    <>
      <div className={styles.stage} data-reading={reading} data-after={after}>
        <div
          ref={hostRef}
          className={styles.terrain}
          data-ready={ready}
          aria-hidden="true"
        />

        <div
          className={styles.labels}
          data-focusing={Boolean(focusPlace)}
          aria-hidden="true"
        >
          {shown?.places.map((p, k) => (
            <div
              key={`${shown.id}-${p.name}`}
              ref={(el) => {
                labelRefs.current[k] = el;
              }}
              className={styles.place}
              style={{ "--i": k } as CSSProperties}
              data-tagged={Boolean(p.tag)}
              data-focus={p.name === focusPlace}
            >
              <span className={styles.dot} />
              <span className={styles.placeName} data-name>
                {p.name}
                {p.tag && <em>{p.tag}</em>}
              </span>
            </div>
          ))}
        </div>

        <div className={styles.dim} aria-hidden="true" />

        {intro}

        <section
          className={styles.switcher}
          aria-label="Countries"
          inert={reading}
        >
          <div className={styles.now}>
            <h2 key={country.id} className={styles.country}>
              {country.name}
            </h2>
            <p className={styles.meta}>
              {index + 1} of {N}
              <span aria-hidden="true"> · </span>
              {country.places.length === 1
                ? "1 place"
                : `${country.places.length} places`}
            </p>
          </div>
          <div className={styles.controls}>
            <button
              type="button"
              className={styles.step}
              onClick={() => go(index - 1)}
              aria-label={`Previous: ${COUNTRIES[(index - 1 + N) % N].name}`}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" />
              </svg>
            </button>
            <button
              type="button"
              className={styles.step}
              onClick={() => go(index + 1)}
              aria-label={`Next: ${COUNTRIES[(index + 1) % N].name}`}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m6 3 5 5-5 5" />
              </svg>
            </button>
            <button
              type="button"
              className={styles.all}
              popoverTarget="country-list"
            >
              All {N}
            </button>
          </div>
          <p className={styles.hint} aria-hidden="true">
            <span className={styles.mouse}>
              Drag to turn · Ctrl/⌘ + scroll to zoom · ← → to travel
            </span>
            <span className={styles.touch}>Drag to turn · Pinch to zoom</span>
          </p>
          {/* Screen readers get the places as text; the map labels are visual only. */}
          <p className={styles.srOnly} aria-live="polite">
            {country.name}:{" "}
            {country.places
              .map((p) => p.name + (p.tag ? ` (${p.tag})` : ""))
              .join(", ")}
            .
          </p>
        </section>
      </div>

      {/* Softens the essay as it scrolls under the fixed header. */}
      <div className={styles.headerVeil} data-shown={underHeader} aria-hidden="true" />

      <div ref={essayRef} className={styles.essayWrap}>
        {children}
      </div>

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
          Borders: Natural Earth. Elevation: Terrain Tiles (Mapzen, AWS Open
          Data: SRTM, GMTED, ETOPO1 and others).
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
