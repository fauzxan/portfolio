"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./sound.module.css";

/* The visitor's choice, kept across pages and visits. Sound is on unless they turned it off. */
const KEY = "sound";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const readPref = () => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};
const writePref = (on: boolean) => {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, "off");
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
  listeners.forEach((l) => l());
};

// Browsers refuse sound before the visitor interacts, so a refused start waits for the first of these.
const GESTURES = ["pointerdown", "keydown", "touchend"] as const;

type Sound = { on: boolean; playing: boolean; press: () => void; buttonRef: React.RefObject<HTMLButtonElement | null> };
const SoundContext = createContext<Sound | null>(null);

/**
 * Ambient loop, on by default. Starts at once where the browser allows it,
 * otherwise on the visitor's first click, tap or key. Fades in and out.
 * Wrap a route's layout in it to keep the music going across its pages.
 */
export function SoundProvider({ src, volume = 0.6, children }: { src: string; volume?: number; children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const fadeRef = useRef(0);
  const on = useSyncExternalStore(subscribe, readPref, () => true);
  const [playing, setPlaying] = useState(false);

  const fadeTo = useCallback((to: number, ms: number, done?: () => void) => {
    const audio = audioRef.current;
    if (!audio) return;
    cancelAnimationFrame(fadeRef.current);
    const from = audio.volume;
    const begin = performance.now();
    const step = (now: number) => {
      // rAF timestamps can precede performance.now(), so clamp both ends.
      const k = Math.min(1, Math.max(0, (now - begin) / ms));
      audio.volume = Math.min(1, Math.max(0, from + (to - from) * k));
      if (k < 1) fadeRef.current = requestAnimationFrame(step);
      else done?.();
    };
    fadeRef.current = requestAnimationFrame(step);
  }, []);

  // Resolves false when the browser refuses sound before an interaction.
  const start = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return Promise.resolve(false);
    if (audio.paused) audio.volume = 0;
    return audio.play().then(
      () => {
        fadeTo(volume, 1200);
        return true;
      },
      () => false,
    );
  }, [volume, fadeTo]);

  // Next keeps a page alive, hidden, after the visitor leaves it. Hiding runs
  // this cleanup, so the music stays on its own pages; coming back resumes it.
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      cancelAnimationFrame(fadeRef.current);
      audio?.pause();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!on) {
      if (audio.paused) audio.volume = 0;
      else fadeTo(0, 500, () => audio.pause());
      return;
    }
    let live = true;
    // The sound button handles its own press, so the first-interaction listener skips it.
    const gesture = (e: Event) => {
      if (buttonRef.current?.contains(e.target as Node)) return;
      disarm();
      if (audio.paused) void start().then((ok) => !ok && arm());
    };
    const arm = () => live && GESTURES.forEach((t) => window.addEventListener(t, gesture, true));
    const disarm = () => GESTURES.forEach((t) => window.removeEventListener(t, gesture, true));
    void start().then((ok) => !ok && arm());
    return () => {
      live = false;
      disarm();
    };
  }, [on, start, fadeTo]);

  // Pressing while the browser still holds the sound back starts it; otherwise it switches.
  const press = () => {
    if (on && !playing) void start();
    else writePref(!on);
  };

  return (
    <SoundContext.Provider value={{ on, playing, press, buttonRef }}>
      <audio
        ref={audioRef}
        src={src}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {children}
    </SoundContext.Provider>
  );
}

/** The on/off switch for the nearest SoundProvider. */
export function SoundButton() {
  const sound = useContext(SoundContext);
  if (!sound) return null;
  const { on, playing, press, buttonRef } = sound;
  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.sound}
      aria-pressed={on}
      data-playing={on && playing}
      onClick={press}
    >
      <span className={styles.wave} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      Sound {on ? "on" : "off"}
    </button>
  );
}

/** Provider and switch together, for a single page. */
export default function SoundToggle({ src, volume }: { src: string; volume?: number }) {
  return (
    <SoundProvider src={src} volume={volume}>
      <SoundButton />
    </SoundProvider>
  );
}
