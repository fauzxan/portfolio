"use client";

import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
  type CSSProperties,
  type RefObject,
} from "react";
import { COMPANIES, type Company } from "./companies";
import styles from "./career.module.css";

/**
 * Cards in a grid. Opening one moves it to the left (a shared-element view
 * transition) while the others leave and its work slides in on the right.
 */
export default function Work() {
  const [open, setOpen] = useState<string | null>(null);
  // Mouse hover and keyboard focus colour the page; touch waits for the tap.
  const [lit, setLit] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const show = (id: string | null) => {
    if (id === open) return;
    if (id) returnTo.current = id;
    startTransition(() => setOpen(id));
    history.replaceState(null, "", id ? `#${id}` : location.pathname);
  };

  // Deep link: /career#ascenda opens that company, on load or when the hash changes.
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const known = COMPANIES.some((c) => c.id === id);
      if (known) returnTo.current = id;
      startTransition(() => setOpen(known ? id : null));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  // A transition covers the page while it plays. A press anywhere finishes it
  // at once, so the page never makes the visitor wait.
  useEffect(() => {
    // Not in the DOM types yet (Chrome 142+, Safari 26+); absent elsewhere is fine.
    const doc = document as Document & { activeViewTransition?: { skipTransition(): void } | null };
    const skip = () => doc.activeViewTransition?.skipTransition();
    document.addEventListener("pointerdown", skip, true);
    return () => document.removeEventListener("pointerdown", skip, true);
  }, []);

  // Keep the moving card on screen. This runs before the transition captures
  // the new layout, so the jump is folded into the card's own movement.
  useLayoutEffect(() => {
    if (open) {
      const top = gridRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) window.scrollBy({ top: top - 96, behavior: "instant" });
    } else if (returnTo.current) {
      const r = cardRefs.current.get(returnTo.current)?.getBoundingClientRect();
      if (r && (r.top < 80 || r.bottom > window.innerHeight)) {
        window.scrollBy({ top: r.top - (window.innerHeight - r.height) / 2, behavior: "instant" });
      }
    }
  }, [open]);

  // Focus follows the view: the heading when a company opens, the card when it closes.
  useEffect(() => {
    if (open) headingRef.current?.focus({ preventScroll: true });
    else if (returnTo.current) cardRefs.current.get(returnTo.current)?.focus({ preventScroll: true });
  }, [open]);

  // Always listening: React holds effects until a view transition ends, and
  // Escape pressed mid-animation must still close.
  const openRef = useRef(open);
  useLayoutEffect(() => {
    openRef.current = open;
  }, [open]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || !openRef.current) return;
      openRef.current = null;
      startTransition(() => setOpen(null));
      history.replaceState(null, "", location.pathname);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const active = COMPANIES.find((c) => c.id === open) ?? null;
  const washOn = active?.id ?? lit;

  return (
    <div className={styles.work} data-open={Boolean(active)} data-active={active?.id}>
      {/* Page colour: one layer per company, crossfaded with opacity. */}
      <div className={styles.washes} aria-hidden="true">
        {COMPANIES.map((c) => (
          <div key={c.id} className={styles.wash} data-on={washOn === c.id} style={{ background: c.color }} />
        ))}
      </div>

      <div ref={gridRef} className={styles.grid}>
        {COMPANIES.map((c, i) =>
          active && active.id !== c.id ? null : (
            <ViewTransition
              key={c.id}
              name={`card-${c.id}`}
              share="card-move"
              update="card-move"
              enter="card-in"
              exit="card-out"
              default="none"
            >
              <Card
                company={c}
                index={i}
                opened={active?.id === c.id}
                onOpen={() => show(active?.id === c.id ? null : c.id)}
                onLight={(on) => setLit((cur) => (on ? c.id : cur === c.id ? null : cur))}
                ref={(el) => {
                  if (el) cardRefs.current.set(c.id, el);
                  else cardRefs.current.delete(c.id);
                }}
              />
            </ViewTransition>
          ),
        )}

        {active && (
          <ViewTransition enter="panel-in" exit="panel-out" default="none">
            <Detail company={active} headingRef={headingRef} onClose={() => show(null)} />
          </ViewTransition>
        )}
      </div>
    </div>
  );
}

function Card({
  company: c,
  index,
  opened,
  onOpen,
  onLight,
  ref,
}: {
  company: Company;
  index: number;
  opened: boolean;
  onOpen: () => void;
  onLight: (on: boolean) => void;
  ref: (el: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      ref={ref}
      type="button"
      className={styles.card}
      data-card={c.id}
      data-opened={opened}
      aria-expanded={opened}
      aria-labelledby={`card-name-${c.id}`}
      aria-describedby={`card-line-${c.id}`}
      aria-controls={opened ? "company-detail" : undefined}
      onClick={onOpen}
      onPointerEnter={(e) => e.pointerType !== "touch" && onLight(true)}
      onPointerLeave={(e) => e.pointerType !== "touch" && onLight(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onLight(true)}
      onBlur={() => onLight(false)}
      style={{ "--i": index } as CSSProperties}
    >
      <span className={styles.thumb} style={{ background: c.tint }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static brand marks, sized by CSS */}
        <img src={c.logo} alt="" className={styles.logo} data-logo={c.id} />
        <span className={styles.hintPill} aria-hidden="true">
          {opened ? "Close" : "View"}
        </span>
      </span>
      <span className={styles.cap}>
        <span id={`card-name-${c.id}`} className={styles.name}>
          {c.name}
        </span>
        <span id={`card-line-${c.id}`} className={styles.line}>
          {c.line}
        </span>
        <span className={styles.tools}>{c.tools}</span>
      </span>
    </button>
  );
}

function Detail({
  company: c,
  headingRef,
  onClose,
}: {
  company: Company;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onClose: () => void;
}) {
  return (
    <article id="company-detail" className={styles.detail} aria-labelledby="company-name">
      <button type="button" className={styles.back} onClick={onClose}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M10 3 5 8l5 5" />
        </svg>
        Back to all companies
      </button>

      <h2 id="company-name" ref={headingRef} tabIndex={-1} className={styles.detailName}>
        {c.name}
      </h2>
      <p className={styles.place}>{c.place}</p>

      <ol className={styles.roles}>
        {c.roles.map((r) => (
          <li key={r.title}>
            <span>{r.title}</span>
            <span className={styles.dates}>{r.dates}</span>
          </li>
        ))}
      </ol>

      {c.work.map((group, g) => (
        <section key={g} className={styles.group}>
          {group.title && <h3 className={styles.groupTitle}>{group.title}</h3>}
          <ul className={styles.items}>
            {group.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
