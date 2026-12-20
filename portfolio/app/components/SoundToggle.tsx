"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./sound.module.css";

/**
 * Ambient loop, off until the visitor turns it on (browsers block sound
 * before a click). Fades in and out instead of cutting.
 */
export default function SoundToggle({ src, volume = 0.6 }: { src: string; volume?: number }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRef = useRef(0);
  const [on, setOn] = useState(false);
  const onRef = useRef(on);
  useEffect(() => {
    onRef.current = on;
  }, [on]);

  // Next keeps a page alive, hidden, after the visitor leaves it. Hiding runs
  // this cleanup, so the music stays on its own page; coming back resumes it.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (onRef.current && audio.paused) {
      audio.volume = volume;
      audio.play().catch(() => setOn(false));
    }
    return () => {
      cancelAnimationFrame(fadeRef.current);
      audio.pause();
    };
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    cancelAnimationFrame(fadeRef.current);
    // Nothing to fade on first load: start silent and paused.
    if (!on && audio.paused) {
      audio.volume = 0;
      return;
    }
    const from = audio.volume;
    const to = on ? volume : 0;
    const start = performance.now();
    const ms = on ? 1200 : 500;
    if (on) audio.play().catch(() => setOn(false));
    const step = (now: number) => {
      // rAF timestamps can precede performance.now(), so clamp both ends.
      const k = Math.min(1, Math.max(0, (now - start) / ms));
      audio.volume = Math.min(1, Math.max(0, from + (to - from) * k));
      if (k < 1) fadeRef.current = requestAnimationFrame(step);
      else if (!on) audio.pause();
    };
    fadeRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(fadeRef.current);
  }, [on, volume]);

  return (
    <>
      <audio ref={audioRef} src={src} loop preload="none" />
      <button type="button" className={styles.sound} aria-pressed={on} onClick={() => setOn((v) => !v)}>
        <span className={styles.wave} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </span>
        Sound {on ? "on" : "off"}
      </button>
    </>
  );
}
