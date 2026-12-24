"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { MindScene } from "./scene";
import styles from "./pursuits.module.css";

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Fixed particle canvas behind the page's own scrolling content. Scroll
 * progress drives the scene; each panel fades in as it nears the middle of the
 * screen. The last panel stays once it arrives.
 */
export default function Mind({ children }: { children: ReactNode }) {
  const mainRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const main = mainRef.current;
    const canvas = canvasRef.current;
    if (!main || !canvas) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panels = [...main.querySelectorAll<HTMLElement>("[data-panel]")];
    let scene: MindScene | null = null;
    let live = true;
    let frame = 0;

    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      scene?.setProgress(p);
      // The intro leaves as the hands start to come apart.
      main.style.setProperty("--hero", (1 - smooth(0.035, 0.14, p)).toFixed(3));
      // Reduced motion: the hands stay; the room darkens behind the text instead.
      main.style.setProperty("--dim", reduced ? smooth(0.08, 0.3, p).toFixed(3) : "0");
      panels.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const off = r.top + r.height / 2 - innerHeight / 2;
        const dist = i === panels.length - 1 ? Math.max(0, off) : Math.abs(off);
        const v = 1 - Math.min(1, dist / (innerHeight * 0.4));
        el.style.setProperty("--v", (v * v * (3 - 2 * v)).toFixed(3));
        el.dataset.shown = String(v > 0.4);
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      scene?.resize();
      onScroll();
    };

    import("./scene")
      .then(({ createMindScene }) => createMindScene(canvas, { reduced }))
      .then((s) => {
        if (!live) return s.dispose();
        scene = s;
        main.dataset.ready = "true";
        update();
      })
      .catch(() => {
        // No WebGL or no hand data: the CSS nebula stands in.
        if (live) main.dataset.fallback = "true";
      });

    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      scene?.dispose();
    };
  }, []);

  return (
    <main ref={mainRef} className={styles.page}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div className={styles.dim} aria-hidden="true" />
      {children}
    </main>
  );
}
