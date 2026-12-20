export type Sky = {
  caption: string;
  /** Sky gradient, top to horizon. */
  top: string;
  mid: string;
  horizon: string;
  horizonY: number;
  ground?: { kind: "water" | "sand" | "city"; near: string; far: string };
  sun?: { x: number; y: number; r: number; core: string; glow: string };
  stars?: boolean;
  clouds?: {
    /** Vertical band the clouds fill, in sky units (0-520). */
    from: number;
    to: number;
    /** Share of puffs drawn, 0-1. */
    coverage: number;
    /** Puff radius at the front row. */
    size: number;
    seed: number;
    light: string;
    shadow: string;
  };
  wing: { lit: string; shade: string };
  cabin: { light: string; mid: string; dark: string; glow: string; seat: string };
};

export const SKIES: Sky[] = [
  {
    caption: "Golden hour, above the clouds",
    top: "#22304f",
    mid: "#b9603d",
    horizon: "#f7b45f",
    horizonY: 260,
    sun: { x: 110, y: 236, r: 16, core: "#fff1c9", glow: "#ffb35c" },
    clouds: { from: 250, to: 520, coverage: 0.95, size: 30, seed: 4, light: "#ffc78a", shadow: "#4a2a3a" },
    wing: { lit: "#f1d3b2", shade: "#6d4b49" },
    cabin: { light: "#f3b67c", mid: "#c88158", dark: "#4b2c31", glow: "#ffb46a", seat: "#5c1a2c" },
  },
  {
    caption: "First light over the cloud deck",
    top: "#9fb4d6",
    mid: "#e8c3cd",
    horizon: "#ffe6d8",
    horizonY: 250,
    sun: { x: 200, y: 214, r: 13, core: "#ffffff", glow: "#ffd9d2" },
    clouds: { from: 240, to: 520, coverage: 0.95, size: 28, seed: 11, light: "#fffaf7", shadow: "#b8909f" },
    wing: { lit: "#f6eef0", shade: "#9b8293" },
    cabin: { light: "#f3c4c9", mid: "#c38499", dark: "#4a2d3c", glow: "#ffd3d6", seat: "#5a1c34" },
  },
  {
    caption: "Midday over open water",
    top: "#2b67ad",
    mid: "#77abde",
    horizon: "#d6eaf8",
    horizonY: 230,
    ground: { kind: "water", far: "#5d8fb8", near: "#1f4f7c" },
    clouds: { from: 250, to: 500, coverage: 0.45, size: 20, seed: 23, light: "#ffffff", shadow: "#8fa3bb" },
    wing: { lit: "#f4f6f8", shade: "#8a97a6" },
    cabin: { light: "#e6e1d8", mid: "#8b8f99", dark: "#2c3240", glow: "#d8ecff", seat: "#3d2638" },
  },
  {
    caption: "Afternoon, crossing the desert",
    top: "#4d82bd",
    mid: "#9cc0df",
    horizon: "#f1dfc0",
    horizonY: 220,
    ground: { kind: "sand", far: "#d8b48a", near: "#a8693f" },
    clouds: { from: 170, to: 330, coverage: 0.4, size: 15, seed: 37, light: "#ffffff", shadow: "#c2a896" },
    wing: { lit: "#f5eee4", shade: "#97806d" },
    cabin: { light: "#f1d2a6", mid: "#a98260", dark: "#3f2e2b", glow: "#ffe2b0", seat: "#4f1f28" },
  },
  {
    caption: "Dusk, chasing the last of the sun",
    top: "#1f1c45",
    mid: "#7d4a87",
    horizon: "#f2876a",
    horizonY: 290,
    sun: { x: 230, y: 292, r: 20, core: "#ffd6a6", glow: "#ff7a5c" },
    clouds: { from: 290, to: 520, coverage: 0.9, size: 28, seed: 52, light: "#ffa48e", shadow: "#33224d" },
    wing: { lit: "#e8b3b0", shade: "#4a3550" },
    cabin: { light: "#d7a6c9", mid: "#85598f", dark: "#2b1d3a", glow: "#f59a86", seat: "#3d1838" },
  },
  {
    caption: "Night, a city underneath",
    top: "#05081a",
    mid: "#111a3a",
    horizon: "#2b3160",
    horizonY: 270,
    stars: true,
    ground: { kind: "city", far: "#151a33", near: "#07090f" },
    wing: { lit: "#5a6185", shade: "#15182a" },
    cabin: { light: "#7c7fb0", mid: "#3a3c62", dark: "#0f1022", glow: "#7f8fd8", seat: "#26102a" },
  },
];

/** Deterministic pseudo-random numbers so server and client render the same sky. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
