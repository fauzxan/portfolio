import { useId } from "react";
import { seeded, type Sky } from "./skies";
import styles from "./cabin.module.css";

const W = 300;
const H = 520;

export default function SkyView({ sky }: { sky: Sky }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rand = seeded(sky.horizonY * 7 + 3);

  const stars = sky.stars
    ? Array.from({ length: 70 }, () => ({
        x: rand() * W,
        y: rand() * sky.horizonY * 0.95,
        r: 0.3 + rand() * 0.8,
        o: 0.35 + rand() * 0.65,
      }))
    : [];

  const lights =
    sky.ground?.kind === "city"
      ? Array.from({ length: 260 }, () => {
          // Clusters thin out towards the horizon.
          const depth = Math.pow(rand(), 0.7);
          return {
            x: rand() * W,
            y: sky.horizonY + 4 + depth * (H - sky.horizonY),
            r: 0.25 + depth * 1.1,
            warm: rand() > 0.25,
          };
        })
      : [];

  return (
    <div className={styles.sky}>
      <svg className={styles.skyLayer} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2={sky.horizonY} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={sky.top} />
            <stop offset="0.6" stopColor={sky.mid} />
            <stop offset="1" stopColor={sky.horizon} />
          </linearGradient>
          {sky.ground && (
            <linearGradient id={`${id}g`} x1="0" y1={sky.horizonY} x2="0" y2={H} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor={sky.ground.far} />
              <stop offset="1" stopColor={sky.ground.near} />
            </linearGradient>
          )}
          {sky.sun && (
            <radialGradient id={`${id}sun`}>
              <stop offset="0" stopColor={sky.sun.glow} stopOpacity="0.85" />
              <stop offset="1" stopColor={sky.sun.glow} stopOpacity="0" />
            </radialGradient>
          )}
        </defs>

        <rect width={W} height={H} fill={`url(#${id}s)`} />
        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
        ))}
        {sky.sun && (
          <>
            <circle cx={sky.sun.x} cy={sky.sun.y} r={sky.sun.r * 7} fill={`url(#${id}sun)`} />
            <circle cx={sky.sun.x} cy={sky.sun.y} r={sky.sun.r} fill={sky.sun.core} />
          </>
        )}
        {sky.ground && <rect y={sky.horizonY} width={W} height={H - sky.horizonY} fill={`url(#${id}g)`} />}
        {sky.ground?.kind === "water" &&
          Array.from({ length: 18 }, (_, i) => {
            const y = sky.horizonY + 6 + Math.pow(i / 18, 1.6) * (H - sky.horizonY);
            return <rect key={i} x={(i * 53) % 220} y={y} width={30 + (i % 5) * 14} height={0.6 + i * 0.06} fill="#fff" opacity={0.12} />;
          })}
        {lights.map((l, i) => (
          <circle key={i} cx={l.x} cy={l.y} r={l.r} fill={l.warm ? "#ffb85c" : "#cfe3ff"} opacity={0.85} />
        ))}
        {sky.ground && <rect y={sky.horizonY - 6} width={W} height={14} fill={sky.horizon} opacity={0.35} />}
      </svg>

      {sky.clouds && <Clouds id={id} clouds={sky.clouds} />}

      <svg className={styles.skyLayer} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}w`} x1="0" y1="320" x2="0" y2="470" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={sky.wing.lit} />
            <stop offset="1" stopColor={sky.wing.shade} />
          </linearGradient>
        </defs>
        <path d="M330 360 L44 322 L36 330 L330 478 Z" fill={`url(#${id}w)`} />
        <path d="M330 360 L44 322" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.2" fill="none" />
        <path d="M330 446 L112 354" stroke={sky.wing.shade} strokeOpacity="0.55" strokeWidth="1" fill="none" />
        <path d="M44 322 L24 272 L34 270 L54 326 Z" fill="var(--accent)" />
        <path d="M36 330 L44 322 L54 326 Z" fill={sky.wing.shade} />
      </svg>
    </div>
  );
}

function Clouds({ id, clouds }: { id: string; clouds: NonNullable<Sky["clouds"]> }) {
  const cw = 480;
  const rand = seeded(clouds.seed * 101 + 7);
  const rows = 11;
  const puffs: { x: number; y: number; rx: number; ry: number }[] = [];
  for (let r = 0; r < rows; r++) {
    // Back rows sit near the horizon and are smaller; front rows are lower and larger.
    const depth = r / (rows - 1);
    const y = clouds.from + Math.pow(depth, 1.35) * (clouds.to - clouds.from);
    const size = clouds.size * (0.3 + 0.7 * depth);
    for (let x = -size; x < cw + size; x += size * (0.9 + rand() * 0.5)) {
      if (rand() > clouds.coverage) continue;
      const k = 0.7 + rand() * 0.6;
      puffs.push({ x, y: y + (rand() - 0.5) * size * 1.1, rx: size * k * 1.4, ry: size * k * 0.75 });
    }
  }

  return (
    <div className={styles.clouds}>
      <svg viewBox={`0 0 ${cw} ${H}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}cp`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={clouds.light} />
            <stop offset="0.45" stopColor={clouds.light} stopOpacity="0.96" />
            <stop offset="1" stopColor={clouds.shadow} />
          </linearGradient>
          <filter id={`${id}cf`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={3} seed={clouds.seed} result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale={clouds.size * 0.55} xChannelSelector="R" yChannelSelector="G" result="fluffed" />
            <feGaussianBlur in="fluffed" stdDeviation={clouds.size * 0.04} />
          </filter>
        </defs>
        <g filter={`url(#${id}cf)`}>
          {puffs.map((p, i) => (
            <ellipse key={i} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={`url(#${id}cp)`} />
          ))}
        </g>
      </svg>
    </div>
  );
}
