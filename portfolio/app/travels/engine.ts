import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { COUNTRIES, TEX_SIZE } from "./countries";

/** Every country is drawn into the same square, PLANE scene units wide. */
const PLANE = 90;
/** Heights are stored divided by this, so every country shares one scale. */
const RELIEF_MAX = 7;
/** The colour behind the map, shared with the page and the home-page portal. */
export const MAP_BG = "#0b0f1f";

const MORPH_MS = 1300;
const SUNRISE_MS = 2200;
/** Labels start arriving this far through the morph. */
const LAND_AT = 0.85;

// Colours below are written as-is (no linear conversion), so hex matches CSS.
THREE.ColorManagement.enabled = false;

// ---------------------------------------------------------------------------
// Shaders

/** x = height / RELIEF_MAX, y = signed distance to the border (−1 inside … 1 outside). */
const SAMPLE = /* glsl */ `
  uniform sampler2D uA;      // baked current state
  uniform sampler2D uB;      // target country: x = height 0..1, y = distance
  uniform float uT;          // morph progress, eased
  uniform float uReliefB;    // target relief / RELIEF_MAX
  vec2 state(vec2 uv) {
    vec2 a = texture2D(uA, uv).xy;
    vec2 b = texture2D(uB, uv).xy;
    b.x *= uReliefB;
    return mix(a, b, uT);
  }
  // Land height in scene units; the sea shelves away from the border.
  float groundY(vec2 s) {
    float inside = 1.0 - smoothstep(-0.06, 0.0, s.y);
    return s.x * ${RELIEF_MAX.toFixed(1)} * inside - smoothstep(0.0, 0.5, s.y) * 0.6;
  }
`;

const vertex = /* glsl */ `
  ${SAMPLE}
  varying vec2 vUv;
  varying float vDist;
  varying vec2 vXZ;
  void main() {
    vUv = vec2(uv.x, 1.0 - uv.y);
    vec3 p = position;
    p.y = groundY(state(vUv));
    vXZ = p.xz;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  ${SAMPLE}
  uniform float uRelief;   // current relief / RELIEF_MAX (mixed)
  uniform float uSpacing;  // contour spacing in stored units (mixed)
  uniform float uSun;      // 0..1 of the current relief: lit above, night below
  uniform float uTime;
  uniform vec3 uBg;
  varying vec2 vUv;
  varying float vDist;
  varying vec2 vXZ;

  float line(float f, float w) {
    float fw = max(fwidth(f), 1e-4);
    float d = abs(fract(f - 0.5) - 0.5) / fw;
    float crowd = 1.0 - smoothstep(0.12, 0.4, fw);
    return (1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, d)) * crowd;
  }

  void main() {
    vec2 s = state(vUv);
    float t = 1.0 / ${TEX_SIZE.toFixed(1)};
    float cell = ${(PLANE / TEX_SIZE).toFixed(5)};
    float dx = (groundY(state(vUv + vec2(t, 0.0))) - groundY(state(vUv - vec2(t, 0.0)))) / (2.0 * cell);
    float dz = (groundY(state(vUv + vec2(0.0, t))) - groundY(state(vUv - vec2(0.0, t)))) / (2.0 * cell);
    vec3 n = normalize(vec3(-dx, 1.0, -dz));
    float diff = max(dot(n, normalize(vec3(0.8, 0.5, 0.25))), 0.0);

    float inside = 1.0 - smoothstep(-0.01, 0.01, s.y);
    float hn = s.x / max(uRelief, 1e-3);
    float lit = smoothstep(uSun - 0.12, uSun + 0.04, hn) * inside;

    // Land: night blue until the sun reaches it, then copper.
    vec3 night = vec3(0.045, 0.055, 0.10) * (0.7 + 0.6 * diff);
    vec3 day = vec3(0.26, 0.15, 0.12) * (0.4 + 0.95 * diff);
    vec3 col = mix(night, day, lit);
    float minor = line(s.x / uSpacing, 0.6);
    float major = line(s.x / (uSpacing * 5.0), 1.3);
    vec3 lineCol = mix(vec3(0.24, 0.32, 0.62), vec3(1.0, 0.76, 0.6) * (0.55 + 0.6 * diff), lit);
    col = mix(col, lineCol, minor * mix(0.35, 0.55, lit) * inside);
    col = mix(col, lineCol * 1.15, major * mix(0.55, 0.9, lit) * inside);

    // Sea: rings drifting out from the border.
    float sea = 1.0 - inside;
    vec3 seaCol = uBg + vec3(0.01, 0.014, 0.03) * (1.0 - smoothstep(0.0, 1.0, s.y));
    col = mix(col, seaCol, sea);
    float rings = line(s.y / 0.075 - uTime * 0.12, 0.7) * (1.0 - smoothstep(0.1, 0.95, s.y)) * step(0.02, s.y);
    col = mix(col, vec3(0.24, 0.32, 0.62), rings * 0.32);

    // The border itself.
    float coast = 1.0 - smoothstep(0.6, 1.8, abs(s.y) / max(fwidth(s.y), 1e-4));
    col = mix(col, mix(vec3(0.42, 0.5, 0.85), vec3(1.0, 0.82, 0.62), max(lit, 0.0)), coast * 0.85);

    // Square frame fade and distance haze.
    float e = max(abs(vXZ.x), abs(vXZ.y));
    float edge = smoothstep(${(PLANE / 2 - 7).toFixed(1)}, ${(PLANE / 2 - 1).toFixed(1)}, e);
    float haze = smoothstep(120.0, 260.0, vDist);
    col = mix(col, uBg, max(edge, haze * 0.8));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const bakeFragment = /* glsl */ `
  ${SAMPLE}
  varying vec2 vUv;
  void main() { gl_FragColor = vec4(state(vUv), 0.0, 1.0); }
`;
const bakeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// ---------------------------------------------------------------------------

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Decode a country PNG: R,G = 16-bit height, B = signed distance. */
async function loadCountry(id: string): Promise<THREE.DataTexture> {
  const res = await fetch(`/travels/countries/${id}.png`);
  if (!res.ok) throw new Error(`${id}: ${res.status}`);
  const bmp = await createImageBitmap(await res.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
  const canvas = document.createElement("canvas");
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const out = new Uint16Array(TEX_SIZE * TEX_SIZE * 2);
  for (let i = 0, j = 0; i < out.length; i += 2, j += 4) {
    out[i] = THREE.DataUtils.toHalfFloat((px[j] * 256 + px[j + 1]) / 65535);
    out[i + 1] = THREE.DataUtils.toHalfFloat((px[j + 2] - 127.5) / 127.5);
  }
  const tex = new THREE.DataTexture(out, TEX_SIZE, TEX_SIZE, THREE.RGFormat, THREE.HalfFloatType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export type Engine = {
  /** Morph to country i. Safe to call mid-morph. */
  show(i: number): void;
  /** Label elements for the landed country, in its place order. */
  setLabels(els: (HTMLElement | null)[]): void;
  /** Slide the map sideways by a fraction of the width (eased), e.g. to clear a reading panel. */
  setShift(fraction: number): void;
  dispose(): void;
};

export function createEngine(
  host: HTMLElement,
  opts: { reduce: boolean; onLanded: (i: number) => void; onError: (e: unknown) => void },
): Engine {
  const { reduce } = opts;
  let disposed = false;
  let raf = 0;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const bg = new THREE.Color(MAP_BG);
  renderer.setClearColor(bg);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 700);

  // Two baked states, ping-ponged, so a new morph can start from wherever the last one was.
  const rtOpts = {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  } as const;
  const rts = [new THREE.WebGLRenderTarget(TEX_SIZE, TEX_SIZE, rtOpts), new THREE.WebGLRenderTarget(TEX_SIZE, TEX_SIZE, rtOpts)];
  let rtIndex = 0;
  const blank = new THREE.DataTexture(new Uint16Array([0, THREE.DataUtils.toHalfFloat(1)]), 1, 1, THREE.RGFormat, THREE.HalfFloatType);
  blank.needsUpdate = true;

  const uniforms = {
    uA: { value: blank as THREE.Texture },
    uB: { value: blank as THREE.Texture },
    uT: { value: 0 },
    uReliefB: { value: 0 },
    uRelief: { value: 0.5 },
    uSpacing: { value: 0.05 },
    uSun: { value: 1.2 },
    uTime: { value: 0 },
    uBg: { value: bg.clone() },
  };

  const bakeMat = new THREE.ShaderMaterial({ vertexShader: bakeVertex, fragmentShader: bakeFragment, uniforms });
  const bakeScene = new THREE.Scene();
  const bakeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMat);
  bakeScene.add(bakeQuad);
  const bakeCam = new THREE.Camera();

  /** Freeze what is on screen now into the other render target and make it uA. */
  const bake = () => {
    rtIndex = 1 - rtIndex;
    const rt = rts[rtIndex];
    renderer.setRenderTarget(rt);
    renderer.render(bakeScene, bakeCam);
    renderer.setRenderTarget(null);
    uniforms.uA.value = rt.texture;
  };

  const segments = window.innerWidth < 810 ? 320 : 512;
  const geometry = new THREE.PlaneGeometry(PLANE, PLANE, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);

  // --- Camera ---------------------------------------------------------------
  const target = new THREE.Vector3(0, 1.5, 0);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.enablePan = false;
  // The page scrolls to an essay below the map, so a plain wheel or a vertical
  // swipe scrolls the page. Ctrl/⌘ + wheel (and trackpad pinch) zoom the map;
  // touch pinch still reaches the controls. The plain wheel still bubbles to
  // the page, so the site's smooth scrolling sees it.
  renderer.domElement.style.touchAction = "pan-y";
  const onWheelCapture = (e: WheelEvent) => {
    controls.enableZoom = e.ctrlKey || e.metaKey;
  };
  const onTouchZoom = () => {
    controls.enableZoom = true;
  };
  host.addEventListener("pointerdown", onTouchZoom, { capture: true, passive: true });
  host.addEventListener("wheel", onWheelCapture, { capture: true, passive: true });
  controls.maxPolarAngle = THREE.MathUtils.degToRad(78);
  controls.autoRotateSpeed = 0.3;
  controls.enabled = false;

  let fitDistance = 100;
  // Horizontal view shift, eased towards its target each frame.
  let shift = 0;
  let shiftTarget = 0;
  const applyView = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    // Render a little below centre so the map clears the copy along the bottom.
    camera.setViewOffset(w, h, -shift * w, h * 0.07, w, h);
  };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 52 : 38;
    // Render a little below centre so the map clears the copy along the bottom.
    applyView();
    camera.updateProjectionMatrix();
    // Keep the whole square in view, whatever the screen shape.
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    fitDistance = Math.max(84, (PLANE * 0.44) / (half * Math.min(1, camera.aspect)));
    controls.minDistance = fitDistance * 0.3;
    controls.maxDistance = fitDistance * 1.6;
  };
  resize();
  window.addEventListener("resize", resize);

  const orbitPos = () =>
    new THREE.Vector3().setFromSpherical(new THREE.Spherical(fitDistance, THREE.MathUtils.degToRad(46), THREE.MathUtils.degToRad(-20))).add(target);

  // Intro: from straight above, down into the orbit.
  const INTRO_MS = 3600;
  let introStart = -1;
  let introDone = reduce;
  const finishIntro = () => {
    if (introDone) return;
    introDone = true;
    controls.enabled = true;
    controls.autoRotate = !reduce;
  };
  const onGrab = () => finishIntro();
  renderer.domElement.addEventListener("pointerdown", onGrab);
  renderer.domElement.addEventListener("wheel", onGrab, { passive: true });
  if (reduce) {
    camera.position.copy(orbitPos());
    controls.enabled = true;
  } else {
    camera.position.set(0, fitDistance * 1.5, 0.01);
  }
  camera.lookAt(target);

  // --- Morph state ----------------------------------------------------------
  const cache = new Map<string, Promise<THREE.DataTexture>>();
  const get = (i: number) => {
    const id = COUNTRIES[i].id;
    if (!cache.has(id)) cache.set(id, loadCountry(id));
    return cache.get(id)!;
  };
  let request = 0;
  let current = -1;
  let morphStart = -1;
  let landed = true;
  let sunStart = -1;
  let from = { relief: 0.5, spacing: 0.05 };
  let to = { relief: 0.5, spacing: 0.05 };
  let breath = 1;
  let sunFrom = 1.2;

  const spacingOf = (i: number) => {
    const c = COUNTRIES[i];
    return (c.interval / c.hmax) * (c.relief / RELIEF_MAX);
  };

  const show = (i: number) => {
    const req = ++request;
    get(i)
      .then((tex) => {
        if (disposed || req !== request) return;
        // Start from whatever is on screen, even mid-morph.
        bake();
        const t = uniforms.uT.value;
        from = { relief: lerp(from.relief, to.relief, t), spacing: lerp(from.spacing, to.spacing, t) };
        to = { relief: COUNTRIES[i].relief / RELIEF_MAX, spacing: spacingOf(i) };
        uniforms.uB.value = tex;
        uniforms.uReliefB.value = to.relief;
        uniforms.uT.value = 0;
        current = i;
        landed = false;
        morphStart = -1;
        sunStart = -1;
        sunFrom = uniforms.uSun.value;
        if (!raf) raf = requestAnimationFrame(tick);
        // Warm the neighbours so the next click has nothing to wait for.
        setTimeout(() => {
          if (disposed) return;
          get((i + 1) % COUNTRIES.length).catch(() => {});
          get((i - 1 + COUNTRIES.length) % COUNTRIES.length).catch(() => {});
        }, MORPH_MS + 200);
      })
      .catch((e) => {
        cache.delete(COUNTRIES[i].id);
        opts.onError(e);
      });
  };

  // --- Labels ---------------------------------------------------------------
  let labelEls: (HTMLElement | null)[] = [];
  const labelWidths: number[] = [];
  const setLabels = (els: (HTMLElement | null)[]) => {
    labelEls = els;
    els.forEach((el, k) => (labelWidths[k] = el?.querySelector<HTMLElement>("[data-name]")?.offsetWidth ?? 80));
  };
  const v = new THREE.Vector3();
  const placed: [number, number, number, number][] = [];
  const overlaps = (r: [number, number, number, number]) =>
    placed.some((p) => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1]);
  const placeLabels = () => {
    if (current < 0 || !labelEls.length) return;
    const w = host.clientWidth;
    const h = host.clientHeight;
    const c = COUNTRIES[current];
    placed.length = 0;
    // Tagged places claim their space first.
    const order = c.places.map((_, k) => k).sort((a, b) => Number(!c.places[a].tag) - Number(!c.places[b].tag));
    for (const k of order) {
      const el = labelEls[k];
      if (!el) continue;
      const p = c.places[k];
      v.set((p.u - 0.5) * PLANE, p.h * c.relief + 0.4, (p.v - 0.5) * PLANE).project(camera);
      const x = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const lw = labelWidths[k] + 14;
      const right: [number, number, number, number] = [x + 6, y - 10, x + 6 + lw, y + 10];
      const left: [number, number, number, number] = [x - 6 - lw, y - 10, x - 6, y + 10];
      let side = "right";
      if (overlaps(right)) side = overlaps(left) ? "none" : "left";
      if (side !== "none") placed.push(side === "right" ? right : left);
      placed.push([x - 5, y - 5, x + 5, y + 5]);
      if (el.dataset.side !== side) el.dataset.side = side;
    }
  };

  // --- Loop -----------------------------------------------------------------
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    uniforms.uTime.value = now / 1000;

    if (!reduce && !introDone) {
      if (introStart < 0) introStart = now;
      const f = easeInOut(clamp01((now - introStart) / INTRO_MS));
      camera.position.lerpVectors(new THREE.Vector3(0, fitDistance * 1.5, 0.01), orbitPos(), f);
      camera.lookAt(target);
      if (f >= 1) finishIntro();
    }

    if (!landed || uniforms.uT.value < 1) {
      if (morphStart < 0) morphStart = now;
      const k = reduce ? 1 : clamp01((now - morphStart) / MORPH_MS);
      const e = easeInOut(k);
      uniforms.uT.value = e;
      uniforms.uRelief.value = lerp(from.relief, to.relief, e);
      uniforms.uSpacing.value = lerp(from.spacing, to.spacing, e);
      // The view breathes out and back in with the morph.
      const b = 1 + 0.1 * Math.sin(Math.PI * e);
      if (introDone) {
        camera.position.sub(controls.target).multiplyScalar(b / breath).add(controls.target);
      }
      breath = b;
      // Night falls as the old country leaves.
      if (!reduce) uniforms.uSun.value = lerp(sunFrom, 1.2, clamp01(k * 2.5));
      if (!landed && k >= LAND_AT) {
        landed = true;
        opts.onLanded(current);
      }
      if (k >= 1) sunStart = now;
    }

    if (reduce) {
      uniforms.uSun.value = -0.2;
    } else if (sunStart >= 0) {
      // Sunrise from the summit down.
      uniforms.uSun.value = lerp(1.2, -0.2, easeOut(clamp01((now - sunStart) / SUNRISE_MS)));
    }

    if (Math.abs(shiftTarget - shift) > 1e-4) {
      shift = reduce ? shiftTarget : lerp(shift, shiftTarget, 0.08);
      if (Math.abs(shiftTarget - shift) <= 1e-4) shift = shiftTarget;
      applyView();
    }
    if (controls.enabled) controls.update();
    renderer.render(scene, camera);
    placeLabels();
  };

  return {
    show,
    setLabels,
    setShift(fraction: number) {
      shiftTarget = fraction;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onGrab);
      renderer.domElement.removeEventListener("wheel", onGrab);
      host.removeEventListener("wheel", onWheelCapture, { capture: true });
      host.removeEventListener("pointerdown", onTouchZoom, { capture: true });
      controls.dispose();
      geometry.dispose();
      material.dispose();
      bakeMat.dispose();
      bakeQuad.geometry.dispose();
      rts.forEach((rt) => rt.dispose());
      blank.dispose();
      cache.forEach((p) => p.then((t) => t.dispose()).catch(() => {}));
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
