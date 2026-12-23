"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteHeader from "../components/SiteHeader";
import SkyView from "./SkyView";
import { SKIES } from "./skies";
import styles from "./cabin.module.css";

const N = SKIES.length;
/** Share of one sky's scroll distance the shade spends moving around each swap. */
const SHADE_SPAN = 0.32;
/** Share of one sky's scroll distance the shade stays fully closed. */
const SHADE_HOLD = 0.06;

/** Sections whose page exists. Clicking the title flies through the window to it. */
const TITLE_LINKS: Record<number, { href: string; color: string }> = {
  2: { href: "/career", color: "#ebe5d8" }, // IDLE.bg in app/career/companies.ts
  3: { href: "/travels", color: "#0b0f1f" }, // MAP_BG in app/travels/engine.ts
  5: { href: "/projects", color: "#f1f1ee" }, // BG in app/projects/projects.ts
};
/** The zoom fades to the destination page's colour, so the hand-off has no flash. */

/** Headline for each sky, in scroll order. Morphs while the shade is moving. */
const TITLES = [
  ["Hey there,", "Welcome on board"],
  ["About Me"],
  ["Career"],
  ["Travels"],
  ["Intellectual Pursuits"],
  ["Projects"],
];


function shadeAt(p: number) {
  const seg = 1 / N;
  const span = SHADE_SPAN * seg;
  const hold = SHADE_HOLD * seg;
  let closed = 0;
  for (let k = 1; k < N; k++) {
    const d = Math.abs(p - k / N);
    if (d >= span) continue;
    const t = Math.min(1, Math.max(0, (span - d) / (span - hold)));
    closed = Math.max(closed, t * t * (3 - 2 * t));
  }
  return closed;
}

/** Which two titles are blending at scroll progress p, and how far (0 = from, 1 = to). */
function morphAt(p: number) {
  const span = SHADE_SPAN / N;
  for (let k = 1; k < N; k++) {
    const d = p - k / N;
    if (Math.abs(d) < span) return { from: k - 1, to: k, t: (d + span) / (2 * span) };
  }
  const i = Math.min(N - 1, Math.floor(p * N));
  return { from: i, to: i, t: 0 };
}

/** Ease-in-out cubic: the window and headline start and settle gently. */
function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

type Layout = { win: number[]; text: number[] };

/**
 * Horizontal offsets per section. Section 0 keeps the opening composition
 * (window centred, headline left). After that the window alternates left, right,
 * left… and the headline takes the other side, the pair centred as one group.
 */
function measureLayout(stage: HTMLElement, win: HTMLElement, headline: HTMLElement): Layout {
  const vw = stage.clientWidth;
  const winW = win.offsetWidth;
  const colW = headline.offsetWidth;
  const margin = 0.044 * vw;
  const win0: number[] = [];
  const text0: number[] = [];

  if (vw < 810) {
    // Phones: the headline stays on top; the window sways to each side.
    const sway = Math.max(0, vw / 2 - margin - winW / 2) * 0.55;
    for (let i = 0; i < N; i++) {
      win0.push(i === 0 ? 0 : i % 2 ? -sway : sway);
      text0.push(0);
    }
    return { win: win0, text: text0 };
  }

  const gap = 0.06 * vw;
  const groupLeft = (vw - (winW + gap + colW)) / 2;
  for (let i = 0; i < N; i++) {
    if (i === 0) {
      win0.push(0);
      text0.push(0);
    } else if (i % 2) {
      // Window left, headline right.
      win0.push(groupLeft + winW / 2 - vw / 2);
      text0.push(groupLeft + winW + gap - margin);
    } else {
      // Window right, headline left.
      win0.push(groupLeft + colW + gap + winW / 2 - vw / 2);
      text0.push(groupLeft - margin);
    }
  }
  return { win: win0, text: text0 };
}

/** Share of the morph each title gets: the old one fades out over the first part, the new one in over the last. */
const MORPH_HALF = 0.6;

/** Blur and opacity for one layer of the morph at visibility v (0 hidden, 1 shown). */
function layerStyle(el: HTMLElement | null, v: number) {
  if (!el) return;
  if (v >= 0.999) {
    el.style.filter = "";
    el.style.opacity = "1";
    return;
  }
  // Past 20px the thresholded layer is already gone, and bigger blurs are expensive.
  const blur = 8 / Math.max(v, 0.001) - 8;
  if (blur > 20) {
    el.style.filter = "";
    el.style.opacity = "0";
    return;
  }
  el.style.filter = `blur(${blur.toFixed(2)}px)`;
  el.style.opacity = `${Math.pow(v, 0.4) * 100}%`;
}

export default function Cabin() {
  const flightRef = useRef<HTMLElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const leavingRef = useRef(false);

  // Next keeps this page alive (hidden) after navigating away. When the visitor
  // comes back, undo the fly-through so the cabin is there again.
  useEffect(() => {
    const stage = stageRef.current;
    const portal = portalRef.current;
    return () => {
      leavingRef.current = false;
      stage?.getAnimations().forEach((a) => a.cancel());
      portal?.getAnimations().forEach((a) => a.cancel());
    };
  }, []);
  const morphRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const glowsRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const [skyIndex, setSkyIndex] = useState(0);
  const [navShown, setNavShown] = useState(false);
  const [pair, setPair] = useState({ from: 0, to: 0 });
  const fromRef = useRef<HTMLSpanElement>(null);
  const toRef = useRef<HTMLSpanElement>(null);
  // The morph layers hold the words React last rendered. Scroll sets their
  // opacity every frame, but React swaps their words a render later, so a
  // layer is only restyled once its words match the pair being blended.
  // Otherwise the old title flashes at full opacity as a morph ends.
  const renderedPair = useRef(pair);
  const morphState = useRef({ from: 0, to: 0, t: 0 });
  // Wide screens put the headline beside the window, so it crosses behind it.
  const crosses = useRef(false);
  const applyLayers = () => {
    const { from, to, t } = morphState.current;
    const shown = renderedPair.current;
    if (shown.from !== from || shown.to !== to) return;
    // The headline crosses behind the window mid-morph. The old title is gone
    // before it reaches the far side and the new one only appears after, so
    // neither shows on the wrong side of the window.
    // Phones keep the headline above the window, so both titles overlap there.
    const h = crosses.current ? MORPH_HALF : 1;
    layerStyle(fromRef.current, Math.max(0, 1 - t / h));
    layerStyle(toRef.current, from === to ? 0 : Math.max(0, (t - (1 - h)) / h));
  };
  const applyLayersRef = useRef(applyLayers);
  useEffect(() => {
    applyLayersRef.current = applyLayers;
  });
  // Runs after React has put the new words in the layers, before paint.
  useLayoutEffect(() => {
    renderedPair.current = pair;
    applyLayersRef.current();
  }, [pair]);

  useEffect(() => {
    let frame = 0;
    let layout: Layout | null = null;
    const measure = () => {
      const stage = stageRef.current;
      const win = windowRef.current;
      const headline = headlineRef.current;
      if (stage && win && headline) {
        layout = measureLayout(stage, win, headline);
        crosses.current = stage.clientWidth >= 810;
      }
    };
    const update = () => {
      frame = 0;
      const flight = flightRef.current;
      if (!flight) return;
      const rect = flight.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const p = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
      // Write straight to the moving elements. An inherited custom property would
      // restyle every descendant, including all six skies, on each scroll frame.
      const shade = shadeAt(p);
      if (shadeRef.current) shadeRef.current.style.transform = `translateY(${((shade - 1) * 95).toFixed(3)}%)`;
      if (dimRef.current) dimRef.current.style.opacity = (shade * 0.35).toFixed(3);
      setSkyIndex(Math.min(N - 1, Math.floor(p * N)));

      const m = morphAt(p);
      setPair((prev) => (prev.from === m.from && prev.to === m.to ? prev : { from: m.from, to: m.to }));
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // Reduced motion: no blur, swap at the midpoint while the shade is closed.
      const t = reduce ? (m.t < 0.5 ? 0 : 1) : m.t;
      // The threshold filter only runs mid-morph, so resting text keeps its antialiasing.
      morphRef.current?.toggleAttribute("data-morphing", t > 0 && t < 1);
      // Window (lead) and headline trade sides over the same span as the shade.
      // The headline passes behind the window while it is mid-morph.
      if (layout) {
        const e = easeInOut(t);
        const wx = layout.win[m.from] + (layout.win[m.to] - layout.win[m.from]) * e;
        const tx = layout.text[m.from] + (layout.text[m.to] - layout.text[m.from]) * e;
        const wt = `translateX(${wx.toFixed(1)}px)`;
        if (windowRef.current) windowRef.current.style.transform = wt;
        if (glowsRef.current) glowsRef.current.style.transform = wt;
        if (headlineRef.current) headlineRef.current.style.transform = `translateX(${tx.toFixed(1)}px)`;
      }
      // The intro belongs to the opening only: gone before the headline reaches the window.
      if (introRef.current) {
        const v = m.from === 0 ? (m.to === 0 ? 1 : Math.max(0, 1 - t * 2.5)) : 0;
        introRef.current.style.opacity = v.toFixed(3);
      }
      morphState.current = { from: m.from, to: m.to, t };
      applyLayersRef.current();
      setNavShown(window.scrollY > window.innerHeight * 0.12);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // Fly into the window: scale the cabin around the glass until the sky fills
  // the screen, fade to the next page's colour, then navigate.
  const flyThrough = (e: MouseEvent<HTMLAnchorElement>) => {
    const href = e.currentTarget.getAttribute("href");
    if (!href || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (leavingRef.current) return;
    leavingRef.current = true;
    const stage = stageRef.current;
    const glass = windowRef.current?.querySelector<HTMLElement>("[data-glass]");
    const portal = portalRef.current;
    if (!stage || !glass || !portal) {
      router.push(href);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = stage.getBoundingClientRect();
    const g = glass.getBoundingClientRect();
    const ox = g.left + g.width / 2 - s.left;
    const oy = g.top + g.height / 2 - s.top;
    const scale = Math.max(s.width / g.width, s.height / g.height) * 1.6;
    const ms = reduce ? 250 : 1100;

    if (!reduce) {
      const origin = `${ox}px ${oy}px`;
      stage.animate([
        { transform: "scale(1)", transformOrigin: origin },
        { transform: `scale(${scale.toFixed(2)})`, transformOrigin: origin },
      ], {
        duration: ms,
        // Starts gently, accelerates through the glass.
        easing: "cubic-bezier(0.6, 0, 0.9, 0.35)",
        fill: "forwards",
      });
    }
    portal
      .animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: reduce ? ms : ms * 0.45,
        delay: reduce ? 0 : ms * 0.55,
        easing: "ease-in",
        fill: "forwards",
      })
      .finished.then(() => router.push(href));
  };

  const steady = pair.from === pair.to ? pair.from : -1;
  const titleLink = TITLE_LINKS[steady];
  const titleHref = titleLink?.href;

  const sky = SKIES[skyIndex];
  const palette = {
    "--wall-light": sky.cabin.light,
    "--wall-mid": sky.cabin.mid,
    "--wall-dark": sky.cabin.dark,
    "--glow": sky.cabin.glow,
    "--seat": sky.cabin.seat,
    "--skies": N,
  } as CSSProperties;

  const wallColors = (s: (typeof SKIES)[number]) =>
    ({
      "--wl": s.cabin.light,
      "--wm": s.cabin.mid,
      "--wd": s.cabin.dark,
      "--wg": s.cabin.glow,
    }) as CSSProperties;

  return (
    <>
      <SiteHeader shown={navShown} />

      <section ref={flightRef} className={styles.flight} style={palette} aria-label="Welcome on board">
        <div ref={stageRef} className={styles.stage}>
          {/* One wall per sky, crossfaded with opacity so the swap never repaints. */}
          <div className={styles.walls}>
            {SKIES.map((s, i) => (
              <div key={i} className={styles.wall} style={wallColors(s)} data-active={i === skyIndex} />
            ))}
          </div>

          {/* Light through the window. Travels with it. */}
          <div ref={glowsRef} className={styles.glows} aria-hidden="true">
            {SKIES.map((s, i) => (
              <div key={i} className={styles.glow} style={wallColors(s)} data-active={i === skyIndex} />
            ))}
          </div>

          <div ref={windowRef} className={styles.window}>
            <div className={styles.bezel} />
            <div className={styles.frame} />
            <div className={styles.glass} data-glass>
              {/* All skies stay mounted, so a swap only flips visibility. */}
              {SKIES.map((s, i) => (
                <div key={i} className={styles.skySlot} data-active={i === skyIndex}>
                  <SkyView sky={s} />
                </div>
              ))}
              <div className={styles.glare} />
              <div ref={shadeRef} className={styles.shade} />
            </div>
            <p className={styles.caption}>
              Sky {skyIndex + 1} of {N}. {sky.caption}
            </p>
          </div>

          <div className={styles.seats} aria-hidden="true">
            <div className={styles.seat} />
            <div className={styles.seat} />
            <div className={styles.seat} />
          </div>
          <div ref={dimRef} className={styles.dim} />

          <div ref={headlineRef} className={styles.headline}>
            <h1 className={styles.srOnly}>Hey there, Welcome on board.</h1>
            <div ref={morphRef} className={styles.morph} aria-hidden="true">
              <span ref={fromRef} className={styles.morphText}>
                {TITLES[pair.from].map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </span>
              <span ref={toRef} className={styles.morphText}>
                {TITLES[pair.to].map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </span>
            </div>
            {titleHref && (
              // The big title is a second pointer target for the same link; the
              // visible line below is the one keyboard and screen readers use.
              <Link href={titleHref} className={styles.titleLink} onClick={flyThrough} tabIndex={-1} aria-hidden="true" />
            )}
            {titleHref ? (
              <Link href={titleHref} className={styles.enter} onClick={flyThrough} data-shown="true">
                Look through the window
                <span className={styles.srOnly}> into {TITLES[steady].join(" ")}</span>
                <span className={styles.arrow} aria-hidden="true">
                  →
                </span>
              </Link>
            ) : (
              <p className={styles.enter} data-shown="false" aria-hidden="true">
                Look through the window
              </p>
            )}
            <div ref={introRef} className={styles.intro}>
              <p className={styles.welcomeLine}>
                You have the window seat.
              </p>
              <p className={styles.cue}>
                Scroll to pull the shade <span aria-hidden="true">↓</span>
              </p>
            </div>
          </div>

          <div ref={portalRef} className={styles.portal} style={{ background: titleLink?.color ?? "transparent" }} aria-hidden="true" />

          <svg className={styles.srOnly} aria-hidden="true" focusable="false">
            <filter id="morph-threshold">
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140"
              />
            </filter>
          </svg>
        </div>
      </section>
    </>
  );
}
