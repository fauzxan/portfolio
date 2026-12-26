"use client";

import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type Lenis from "lenis";

/**
 * Eases wheel and trackpad scrolling site-wide, so a hard flick glides
 * instead of jumping past the scroll-driven scenes. Touch keeps the phone's
 * own scrolling, and reduced motion keeps the browser's.
 */
export default function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    import("lenis").then(({ default: L }) => {
      if (cancelled) return;
      lenisRef.current = new L({
        autoRaf: true,
        // Lower lerp glides longer; a smaller multiplier covers less ground per flick.
        lerp: 0.035,
        wheelMultiplier: 0.75,
        // Scrollable panels (country list, project slides) keep scrolling on their own.
        allowNestedScroll: true,
        // In-page links (#why, #top) glide too; header height clears the target.
        anchors: true,
        stopInertiaOnNavigate: true,
      });
    });
    return () => {
      cancelled = true;
      lenisRef.current?.destroy();
      lenisRef.current = null;
    };
  }, []);

  // A new page has a new height, and Next sets its scroll position itself;
  // pick both up so the next wheel starts from where the page actually is.
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    const id = requestAnimationFrame(() => {
      lenis.resize();
      lenis.scrollTo(window.scrollY, { immediate: true, force: true });
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}
