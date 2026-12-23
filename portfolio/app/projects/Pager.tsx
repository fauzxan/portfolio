"use client";

import Link from "next/link";
import {
  Children,
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
  type ReactNode,
} from "react";
import styles from "./projects.module.css";

type Entry = { slug: string; name: string };
type Pager = { active: number; count: number; go: (i: number) => void; entries: Entry[] };

const PagerContext = createContext<Pager | null>(null);

const usePager = () => {
  const ctx = use(PagerContext);
  if (!ctx) throw new Error("Pager parts must sit inside <Pager>.");
  return ctx;
};

/** Left edge of slide i when it is centred in the pager. */
const targetLeft = (pager: HTMLElement, i: number) => {
  const slide = pager.children[i] as HTMLElement | undefined;
  return slide ? slide.offsetLeft - (pager.clientWidth - slide.clientWidth) / 2 : 0;
};

/**
 * Every project as a slide in one horizontal scroller, so trackpads, touch and
 * the edge arrows all move between projects with native, interruptible scroll.
 * The URL and title follow the slide that settles in the middle.
 */
export default function Pager({ entries, start, children }: { entries: Entry[]; start: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(start);
  const activeRef = useRef(start);
  const slides = Children.toArray(children);

  // Land on the requested project before the first paint after a client navigation.
  useLayoutEffect(() => {
    const pager = ref.current;
    if (!pager) return;
    pager.scrollLeft = targetLeft(pager, start);
    pager.setAttribute("data-ready", "");
  }, [start]);

  const go = (i: number) => {
    const pager = ref.current;
    if (!pager || i < 0 || i >= entries.length) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pager.scrollTo({ left: targetLeft(pager, i), behavior: reduce ? "instant" : "smooth" });
  };
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  // Follow the slide that settles in the middle.
  useEffect(() => {
    const pager = ref.current;
    if (!pager) return;
    let timer = 0;
    const settle = () => {
      const mid = pager.scrollLeft + pager.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      [...pager.children].forEach((el, i) => {
        const s = el as HTMLElement;
        const d = Math.abs(s.offsetLeft + s.clientWidth / 2 - mid);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      if (best === activeRef.current) return;
      activeRef.current = best;
      setActive(best);
      history.replaceState(history.state, "", `/projects/${entries[best].slug}`);
      document.title = `${entries[best].name} · Projects · Fauzaan`;
    };
    // scrollend where supported; a short debounce everywhere else.
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(settle, 140);
    };
    pager.addEventListener("scroll", onScroll, { passive: true });
    pager.addEventListener("scrollend", settle);
    return () => {
      clearTimeout(timer);
      pager.removeEventListener("scroll", onScroll);
      pager.removeEventListener("scrollend", settle);
    };
  }, [entries]);

  // ← → move between projects unless focus is in a field or the menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, [popover]")) return;
      if (e.key === "ArrowRight") goRef.current(activeRef.current + 1);
      else if (e.key === "ArrowLeft") goRef.current(activeRef.current - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const count = entries.length;
  return (
    <PagerContext value={{ active, count, go, entries }}>
      <div ref={ref} id="project-pager" className={styles.pager}>
        {slides.map((slide, i) => (
          <section
            key={entries[i].slug}
            className={styles.slide}
            data-start={i === start || undefined}
            inert={i !== active}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${entries[i].name}`}
          >
            {slide}
          </section>
        ))}
      </div>
      <button
        type="button"
        className={styles.peek}
        data-side="prev"
        hidden={active === 0}
        onClick={() => go(active - 1)}
        aria-label={active > 0 ? `Previous project: ${entries[active - 1].name}` : "Previous project"}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M10 3 5 8l5 5" />
        </svg>
      </button>
      <button
        type="button"
        className={styles.peek}
        data-side="next"
        hidden={active === count - 1}
        onClick={() => go(active + 1)}
        aria-label={active < count - 1 ? `Next project: ${entries[active + 1].name}` : "Next project"}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m6 3 5 5-5 5" />
        </svg>
      </button>
    </PagerContext>
  );
}

/** The hero image carries the shared-element name only while its slide is the active one. */
export function HeroMorph({ index, slug, children }: { index: number; slug: string; children: ReactNode }) {
  const { active } = usePager();
  if (index !== active) return children;
  return (
    <ViewTransition name={`media-${slug}`} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}

/** Footer of each slide: the next project, or the way back to the list on the last one. */
export function NextProject({ index }: { index: number }) {
  const { go, entries, count } = usePager();
  if (index === count - 1) {
    return (
      <Link href="/projects" transitionTypes={["nav-back"]} className={styles.nextCard}>
        <span className={styles.nextLabel}>That&rsquo;s all {count}</span>
        <span className={styles.nextName}>
          Back to all projects <span aria-hidden="true">↑</span>
        </span>
      </Link>
    );
  }
  const next = entries[index + 1];
  return (
    <button type="button" className={styles.nextCard} onClick={() => go(index + 1)}>
      <span className={styles.nextLabel}>Next project</span>
      <span className={styles.nextName}>
        {next.name} <span aria-hidden="true">→</span>
      </span>
    </button>
  );
}
