import * as THREE from "three";

/** Page background, also the home cabin's fade colour for this page. */
export const BG = "#03050a";

export type MindScene = {
  /** Scroll progress through the page, 0 to 1. */
  setProgress(p: number): void;
  resize(): void;
  dispose(): void;
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* Full-screen nebula: blue on the left, red on the right, stars, one bright star. */
const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const BG_FRAG = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uAspect;
uniform float uFade;
varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float t = uTime * 0.012;
  vec2 q = vec2(fbm(p * 1.5 + t), fbm(p * 1.5 + vec2(5.2, 1.3) - t));
  float n = fbm(p * 2.1 + q * 1.9);
  float clouds = smoothstep(0.5, 1.0, n);
  float wisps = pow(fbm(p * 4.6 + q * 3.2), 3.2);

  // Blue owns the left, red the right; the seam runs through the middle.
  float diag = p.x / max(uAspect, 1.0) * 1.6 - p.y * 0.25;
  float blueW = smoothstep(0.1, -0.85, diag);
  float redW = smoothstep(-0.1, 0.85, diag);
  vec3 blue = vec3(0.1, 0.4, 1.0);
  vec3 red = vec3(1.0, 0.16, 0.06);

  vec3 col = vec3(0.006, 0.01, 0.022);
  col += blue * (clouds * 0.5 + wisps * 1.5) * blueW;
  col += red * (clouds * 0.45 + wisps * 1.35) * redW;
  float edge = max(uAspect, 1.0) * 0.5;
  col += blue * 1.2 * exp(-length(p - vec2(-edge, -0.04)) * 4.2) * (0.35 + n);
  col += red * 1.0 * exp(-length(p - vec2(edge, 0.06)) * 4.0) * (0.35 + n);

  vec2 g = vUv * vec2(uAspect, 1.0) * 230.0;
  float h = hash(floor(g));
  float star = step(0.986, h) * smoothstep(0.38, 0.0, length(fract(g) - 0.5)) * (0.35 + 0.65 * fract(h * 91.7));
  col += vec3(0.85, 0.9, 1.0) * star;

  vec2 sp = p - vec2(min(uAspect, 1.6) * 0.28, 0.3);
  float d = length(sp);
  col += vec3(1.0, 0.42, 0.28) * 0.00028 / (d * d + 0.00035);
  col += vec3(1.0, 0.85, 0.75) * smoothstep(0.01, 0.0, d);

  gl_FragColor = vec4(col * uFade, 1.0);
}`;

/*
 * Particles. Three states mixed by scroll:
 * hands (with a slow shimmer) → dissolved cloud → a tunnel streaming past the
 * camera toward the dark hole in the middle.
 */
const PT_VERT = /* glsl */ `
uniform float uP;
uniform float uTime;
uniform float uTravel;
uniform float uSpeed;
uniform float uDpr;
uniform float uAspect;
uniform float uScale;
uniform float uRot;
uniform vec2 uOffset;
uniform float uGlow;
uniform float uBright;
attribute vec3 aHand;
attribute vec4 aSeed;
attribute vec3 aMeta;
attribute vec3 aLook;
varying vec3 vColor;
varying float vAlpha;
varying vec2 vDir;
varying float vStretch;

void main() {
  float side = aMeta.x;
  float shade = aMeta.y;
  float dust = aMeta.z;

  // Hands: close the last bit of the gap, then breathe.
  vec3 h = aHand;
  // The hands glide along the line between their fingertips until only a
  // hair's gap is left (index tips in hands.bin: -0.384,-0.150 and 0.384,-0.404).
  float approach = smoothstep(0.0, 0.13, uP) * (1.0 - dust);
  vec2 gap = vec2(0.768, -0.254);
  h.xy += (side < 0.5 ? 1.0 : -1.0) * gap * (0.5 - 0.022 / length(gap)) * approach;
  float c = cos(uRot), s = sin(uRot);
  h.xy = mat2(c, s, -s, c) * h.xy;
  h *= uScale;
  h.xy += uOffset;
  float ph = aSeed.w * 6.2831;
  h += 0.005 * vec3(sin(uTime * 1.3 + ph), cos(uTime * 1.1 + ph * 1.7), sin(uTime * 0.9 + ph * 2.3));

  // Dissolve, staggered per particle.
  float d = smoothstep(0.14 + aSeed.x * 0.07, 0.26 + aSeed.y * 0.09, uP);
  vec3 dir = normalize(aSeed.xyz - 0.5 + 1e-4);
  vec3 swirl = vec3(-h.y, h.x, 0.0) * 0.5;
  vec3 cloud = h + (dir * (0.5 + aSeed.w * 2.4) + swirl) * d;

  // Tunnel around the view axis, travelling toward the camera.
  float t = smoothstep(0.26 + aSeed.z * 0.06, 0.46 + aSeed.x * 0.04, uP);
  float L = 24.0;
  // Angle and depth get their own random numbers. Reusing the seeds that time
  // each particle's arrival left a dark seam where the angle wraps around.
  float hA = fract(sin(dot(aSeed.xy, vec2(12.9898, 78.233))) * 43758.5453);
  float hZ = fract(sin(dot(aSeed.zw, vec2(39.3468, 11.135))) * 24634.6345);
  float z = mod(hZ * L + uTravel, L) - (L - 4.6);
  float ang = hA * 6.2831;
  float rad = 0.28 + pow(aSeed.y, 1.35) * 2.8;
  vec3 tunnel = vec3(cos(ang) * rad * max(1.0, uAspect * 0.8), sin(ang) * rad, z);

  vec3 pos = mix(cloud, tunnel, t);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vec4 clip = projectionMatrix * mv;
  gl_Position = clip;

  float depth = max(0.2, -mv.z);
  vec2 ndc = clip.xy / clip.w;
  vec2 radial = ndc * vec2(uAspect, 1.0);
  vDir = length(radial) > 1e-4 ? normalize(radial) : vec2(1.0, 0.0);
  // Streaks even at rest; scrolling stretches them further.
  vStretch = 1.0 + t * clamp((1.8 + uSpeed * 0.5) * 2.2 / depth, 0.0, 18.0);
  float luma = aLook.x, edge = aLook.y, tip = aLook.z;
  float sparkle = step(0.992, aSeed.w);
  // Hands are fine dust: tiny points at low opacity that build up where dense.
  float dustPx = uGlow > 0.5
    ? clamp((4.5 + edge * 0.5) * uDpr * 12.0 / depth, 0.7, 9.0)
    : clamp((1.7 + edge * 0.4 + sparkle * 0.8) * uDpr * 12.0 / depth, 0.7, 4.0);
  float streakPx = min(min(2.3 * 5.0 / depth, 3.2) * (0.7 + 0.5 * shade) * vStretch, 120.0) * uDpr;
  gl_PointSize = mix(dustPx, streakPx, max(t, dust * 0.6));

  vec3 blue = vec3(0.45, 0.75, 1.0);
  vec3 red = vec3(1.0, 0.32, 0.2);
  // Twinkle on the hands only; the tunnel holds still between scrolls.
  float twinkle = 0.75 + 0.25 * sin(aSeed.w * 80.0 + uTime * 0.6 * (1.0 - t));
  vec3 base = (side < 0.5 ? blue : red) * mix((0.9 + edge * 0.7) * twinkle * 1.35, 0.9 + shade * 0.9, dust);
  // Bright skin in the photo runs toward white, as a glowing core.
  base = mix(base, vec3(1.0), smoothstep(0.4, 0.95, luma) * 0.25 * (1.0 - dust));
  vec3 streak = mix(base, vec3(0.8, 0.84, 0.95), 0.4);
  vColor = mix(base, streak, t);

  // Hand alpha: faded at the arm's cut edge, brighter on bright skin and edges.
  float handA = smoothstep(0.02, 0.3, tip) * (0.55 + 0.45 * luma) * (1.0 + edge * 0.5) * (uGlow > 0.5 ? 0.04 : 0.16) / 0.16;
  // Loose dust stays faint until the tunnel forms.
  float alpha = mix(handA * 0.16 * 0.85, 0.3 * (0.35 + 0.65 * shade) * mix(0.25, 1.0, d), dust);
  // In the tunnel every particle is a streak with its own opacity.
  alpha = mix(alpha, 0.34 * (0.55 + 0.45 * shade), t);
  alpha *= mix(1.0, 0.8, d);
  float fade = smoothstep(L * -0.8, L * -0.45, z) * smoothstep(4.8, 2.8, z);
  alpha *= mix(1.0, 1.6, t);
  alpha *= mix(1.0, fade, t);
  alpha *= mix(1.0, 1.0 - t, uGlow);
  // Smaller hands pack more points per pixel; keep them from blowing out.
  alpha *= mix(uBright, 1.0, max(t, dust));
  vAlpha = alpha;
}`;

const PT_FRAG = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying float vAlpha;
varying vec2 vDir;
varying float vStretch;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  c.y = -c.y;
  float along = dot(c, vDir);
  float across = dot(c, vec2(-vDir.y, vDir.x));
  float r = length(vec2(along, across * vStretch));
  float a = 1.0 - smoothstep(0.08, 0.5, r);
  if (a < 0.001) discard;
  gl_FragColor = vec4(vColor, a * vAlpha);
}`;

export async function createMindScene(canvas: HTMLCanvasElement, opts: { reduced: boolean }): Promise<MindScene> {
  const res = await fetch("/pursuits/hands.bin");
  if (!res.ok) throw new Error(`hands.bin ${res.status}`);
  const buf = await res.arrayBuffer();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setClearColor(BG);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
  camera.position.set(0, 0, 5);

  // Nebula.
  const bgGeo = new THREE.BufferGeometry();
  bgGeo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: BG_VERT,
    fragmentShader: BG_FRAG,
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uFade: { value: 1 } },
    depthTest: false,
    depthWrite: false,
  });
  const bg = new THREE.Mesh(bgGeo, bgMat);
  bg.frustumCulled = false;
  bg.renderOrder = -1;
  scene.add(bg);

  // Hands: 10 bytes a point (int16 x, y, z at 1/4096; uint8 side, luma, edge, along).
  const small = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  const view = new DataView(buf);
  const total = buf.byteLength / 10;
  const stride = small ? 2 : 1;
  const handCount = Math.floor(total / stride / 2) * 2;
  const dustCount = small ? 6000 : 14000;
  const count = handCount + dustCount;
  const hand = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const meta = new Float32Array(count * 3);
  const look = new Float32Array(count * 3);
  let rng = 12345;
  const rnd = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < handCount; i++) {
    // hands.bin alternates left, right; thin in pairs so both hands stay.
    const o = ((Math.floor(i / 2) * stride) * 2 + (i % 2)) * 10;
    hand[i * 3] = view.getInt16(o, true) / 4096;
    hand[i * 3 + 1] = view.getInt16(o + 2, true) / 4096;
    hand[i * 3 + 2] = view.getInt16(o + 4, true) / 4096;
    meta[i * 3] = view.getUint8(o + 6);
    look[i * 3] = view.getUint8(o + 7) / 255;
    look[i * 3 + 1] = view.getUint8(o + 8) / 255;
    look[i * 3 + 2] = view.getUint8(o + 9) / 255;
    meta[i * 3 + 1] = look[i * 3] * 0.6 + 0.4;
  }
  for (let i = handCount; i < count; i++) {
    const x = (rnd() * 2 - 1) * 4.2;
    hand[i * 3] = x;
    hand[i * 3 + 1] = (rnd() * 2 - 1) * 2.4;
    hand[i * 3 + 2] = -1 - rnd() * 4;
    meta[i * 3] = x + (rnd() - 0.5) * 2 < 0 ? 0 : 1;
    meta[i * 3 + 1] = rnd();
    meta[i * 3 + 2] = 1;
    look[i * 3] = 0.5;
    look[i * 3 + 2] = 1;
  }
  for (let i = 0; i < count * 4; i++) seed[i] = rnd();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(hand, 3));
  geo.setAttribute("aHand", new THREE.BufferAttribute(hand, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  geo.setAttribute("aMeta", new THREE.BufferAttribute(meta, 3));
  geo.setAttribute("aLook", new THREE.BufferAttribute(look, 3));
  const uniforms = {
    uP: { value: 0 },
    uTime: { value: 0 },
    uTravel: { value: 0 },
    uSpeed: { value: 0 },
    uDpr: { value: 1 },
    uAspect: { value: 1 },
    uScale: { value: 1 },
    uRot: { value: 0 },
    uOffset: { value: new THREE.Vector2(0, 0) },
    uGlow: { value: 0 },
    uBright: { value: 1 },
  };
  const ptMat = new THREE.ShaderMaterial({
    vertexShader: PT_VERT,
    fragmentShader: PT_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const glowMat = ptMat.clone();
  glowMat.uniforms = { ...uniforms, uGlow: { value: 1 } };
  const glow = new THREE.Points(geo, glowMat);
  glow.frustumCulled = false;
  scene.add(glow);
  const points = new THREE.Points(geo, ptMat);
  points.frustumCulled = false;
  scene.add(points);

  let target = 0;
  let p = 0;
  let time = 0;
  let travel = 0;
  let speed = 0;
  let raf = 0;
  let last = performance.now();

  const resize = () => {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const aspect = w / h;
    uniforms.uDpr.value = dpr;
    uniforms.uAspect.value = aspect;
    bgMat.uniforms.uAspect.value = aspect;
    // Portrait: turn the arms corner to corner and shrink them so both hands
    // fit, keeping the point where they meet just above the middle.
    const portrait = aspect < 1;
    const rot = portrait ? -Math.min(0.6, (1 - aspect) * 1.1) : 0;
    const scale = portrait ? Math.max(0.5, aspect * 1.3) : Math.min(1, 0.72 + aspect * 0.2);
    const meet = { x: 0, y: -0.277 }; // midpoint between the two fingertips in hands.bin
    const c = Math.cos(rot), s = Math.sin(rot);
    uniforms.uRot.value = rot;
    uniforms.uScale.value = scale;
    uniforms.uOffset.value.set(
      portrait ? -(c * meet.x - s * meet.y) * scale : 0,
      portrait ? -0.05 - (s * meet.x + c * meet.y) * scale : 0,
    );
    uniforms.uBright.value = portrait ? Math.min(1, 0.25 + scale * 0.5) : 1;
  };

  const draw = () => {
    const t = smooth(0.26, 0.48, p);
    uniforms.uP.value = p;
    uniforms.uTime.value = time;
    uniforms.uTravel.value = travel;
    uniforms.uSpeed.value = speed;
    bgMat.uniforms.uTime.value = time;
    bgMat.uniforms.uFade.value = 1 - smooth(0.15, 0.36, p) * 0.94 - t * 0.04;
    renderer.render(scene, camera);
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    p += (target - p) * (1 - Math.exp(-dt * 7));
    // Breathing, twinkle and the nebula's swirl run only while the hands are
    // whole; once they dissolve, nothing moves unless the visitor scrolls.
    time += dt * (1 - smooth(0.12, 0.16, p));
    // The tunnel moves with scroll only.
    const next = p * 110;
    const v = (next - travel) / Math.max(dt, 1e-3);
    travel = next;
    speed += (v - speed) * (1 - Math.exp(-dt * 6));
    draw();
    raf = requestAnimationFrame(frame);
  };

  resize();
  if (opts.reduced) {
    draw();
  } else {
    raf = requestAnimationFrame(frame);
  }

  return {
    setProgress(next) {
      // Reduced motion keeps the hands still; the page dims behind the text instead.
      if (opts.reduced) return;
      target = next;
    },
    resize() {
      resize();
      if (opts.reduced) draw();
    },
    dispose() {
      cancelAnimationFrame(raf);
      geo.dispose();
      ptMat.dispose();
      glowMat.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      renderer.dispose();
    },
  };
}
