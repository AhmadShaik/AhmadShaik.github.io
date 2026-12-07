import * as THREE from 'three';
import { latentTokens } from '../content';
import { reducedMotion } from '../util';

const vert = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aTarget;
  attribute vec3 aRand;   // x: delay, y: size, z: kind (0 ambient, 1 text)
  uniform float uMorph;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform float uPx;
  varying float vGlow;
  varying float vKind;
  varying float vRand;

  void main() {
    float d = aRand.x * 0.45;
    float t = clamp((uMorph - d) / (1.0 - 0.45), 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(aStart, aTarget, t);

    // latent drift
    float ph = aRand.x * 6.2831 + aRand.y * 3.0;
    float amp = mix(14.0, 1.2, t * aRand.z);
    p.x += sin(uTime * 0.35 + ph) * amp;
    p.y += cos(uTime * 0.29 + ph * 1.3) * amp;
    p.z += sin(uTime * 0.23 + ph * 0.7) * amp;

    // query-vector influence
    vec2 dm = p.xy - uMouse;
    float dist = length(dm);
    float infl = uMouseOn * smoothstep(170.0, 0.0, dist);
    p.xy += normalize(dm + 0.0001) * infl * 26.0;
    vGlow = infl;
    vKind = aRand.z;
    vRand = aRand.y;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float base = mix(1.4, 2.3, aRand.y) * mix(1.0, 1.6, aRand.z * t);
    gl_PointSize = (base + infl * 3.0) * uPx * (700.0 / -mv.z);
  }
`;

const frag = /* glsl */ `
  varying float vGlow;
  varying float vKind;
  varying float vRand;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.0, r);
    vec3 dim = mix(vec3(0.30, 0.37, 0.48), vec3(0.16, 0.47, 0.66), step(0.93, vRand));
    vec3 txt = vec3(0.90, 0.93, 0.97);
    vec3 col = mix(dim, txt, vKind);
    col = mix(col, vec3(0.21, 0.71, 0.63), vGlow);
    float alpha = a * mix(0.5, 1.0, max(vKind, vGlow));
    gl_FragColor = vec4(col, alpha);
  }
`;

function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function sampleText(W: number, H: number): Float32Array {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const narrow = W < 760;
  const lines = narrow ? ['SHAIK', 'AHMAD'] : ['SHAIK AHMAD'];
  let size = narrow ? Math.min(W * 0.26, H * 0.14) : Math.min(W * 0.115, H * 0.2);
  ctx.font = `700 ${size}px Geist, system-ui, sans-serif`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const maxW = W * (narrow ? 0.86 : 0.8);
  if (widest > maxW) { size *= maxW / widest; ctx.font = `700 ${size}px Geist, system-ui, sans-serif`; }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cy = H * (narrow ? 0.3 : 0.36);
  lines.forEach((l, i) => ctx.fillText(l, W / 2, cy + (i - (lines.length - 1) / 2) * size * 0.95));

  const img = ctx.getImageData(0, 0, W, H).data;
  const step = Math.max(2, Math.round(size / 55));
  const pts: number[] = [];
  for (let y = 0; y < H; y += step)
    for (let x = 0; x < W; x += step)
      if (img[(y * W + x) * 4 + 3] > 128) pts.push(x - W / 2, H / 2 - y);
  return new Float32Array(pts);
}

export function initHero(onFps?: (fps: number) => void) {
  const canvas = document.getElementById('latent') as HTMLCanvasElement;
  const linesSvg = document.getElementById('query-lines') as unknown as SVGSVGElement;
  const labelsEl = document.getElementById('query-labels')!;
  const hero = canvas.parentElement!;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch {
    canvas.style.display = 'none';
    return { start() {} };
  }
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 5000);
  const group = new THREE.Group();
  scene.add(group);

  const uniforms = {
    uMorph: { value: 0 },
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(9999, 9999) },
    uMouseOn: { value: 0 },
    uPx: { value: dpr },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  let points: THREE.Points | null = null;
  let W = 0, H = 0;

  type Anchor = { x: number; y: number; label: string };
  let anchors: Anchor[] = [];

  function build() {
    W = hero.clientWidth; H = hero.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = H / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.updateProjectionMatrix();

    const textPts = sampleText(W, H);
    const nText = textPts.length / 2;
    const count = W < 760 ? 6000 : 15000;
    const textCount = Math.min(Math.round(count * 0.66), Math.max(nText, 1));
    const start = new Float32Array(count * 3);
    const target = new Float32Array(count * 3);
    const rand = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const sx = gauss() * W * 0.32, sy = gauss() * H * 0.34, sz = gauss() * 220;
      start.set([sx, sy, sz], i * 3);
      const isText = i < textCount && nText > 0;
      if (isText) {
        const k = Math.floor(Math.random() * nText);
        target.set([textPts[k * 2] + (Math.random() - 0.5) * 2, textPts[k * 2 + 1] + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 16], i * 3);
      } else {
        target.set([sx * 1.15, sy * 1.1, sz], i * 3);
      }
      rand.set([Math.random(), Math.random(), isText ? 1 : 0], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(start, 3));
    geo.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
    geo.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 3));
    if (points) { points.geometry.dispose(); group.remove(points); }
    points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    group.add(points);

    // Skill anchors: scattered through the latent cloud, in screen space.
    anchors = latentTokens.map((label, i) => {
      const a = (i / latentTokens.length) * Math.PI * 2 + Math.random() * 0.3;
      const r = 0.25 + Math.random() * 0.22;
      return { label, x: W / 2 + Math.cos(a) * W * r * 1.05, y: H * 0.42 + Math.sin(a) * H * r * 1.1 };
    });
    labelsEl.innerHTML = anchors.map((a) => `<div class="qlabel" style="left:${a.x}px;top:${a.y}px;opacity:0">${a.label}<b></b></div>`).join('');
    linesSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }

  // ---- query vector (mouse / auto) ----
  let mx = -9999, my = -9999, lastMove = 0, mouseIn = false;
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    lastMove = performance.now(); mouseIn = true;
  });
  hero.addEventListener('pointerleave', () => { mouseIn = false; });

  const labelEls = () => labelsEl.children as HTMLCollectionOf<HTMLElement>;
  function updateQuery(qx: number, qy: number, on: number) {
    uniforms.uMouse.value.set(qx - W / 2, H / 2 - qy);
    uniforms.uMouseOn.value += (on - uniforms.uMouseOn.value) * 0.12;
    const scored = anchors.map((a, i) => ({ i, d: Math.hypot(a.x - qx, a.y - qy) })).sort((a, b) => a.d - b.d);
    const top = new Set(on > 0.5 ? scored.slice(0, 3).filter((s) => s.d < 340).map((s) => s.i) : []);
    let lines = '';
    const els = labelEls();
    scored.forEach(({ i, d }) => {
      const el = els[i];
      if (!el) return;
      const show = top.has(i);
      el.style.opacity = show ? '1' : '0';
      if (show) {
        const sim = Math.max(0, 1 - d / 900);
        el.lastElementChild!.textContent = sim.toFixed(2);
        lines += `<line x1="${qx}" y1="${qy}" x2="${anchors[i].x}" y2="${anchors[i].y}" stroke="rgba(54,182,160,.45)" stroke-dasharray="2 4"/><circle cx="${anchors[i].x}" cy="${anchors[i].y}" r="3" fill="#36b6a0"/>`;
      }
    });
    if (on > 0.5) lines += `<circle cx="${qx}" cy="${qy}" r="16" fill="none" stroke="rgba(54,182,160,.5)"/><circle cx="${qx}" cy="${qy}" r="2.5" fill="#36b6a0"/>`;
    linesSvg.innerHTML = lines;
  }

  // ---- loop ----
  let running = false, visible = true, morphStart = 0, raf = 0;
  const clock = new THREE.Clock();
  let frames = 0, fpsT = performance.now();
  const rm = reducedMotion();

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    uniforms.uTime.value = rm ? 0 : t;
    uniforms.uMorph.value = rm ? 1 : Math.min(1, (performance.now() - morphStart) / 2600);

    const now = performance.now();
    let qx = mx, qy = my, on = mouseIn ? 1 : 0;
    if (!mouseIn && now - lastMove > 2500 && uniforms.uMorph.value >= 1 && !rm) {
      // idle: an autonomous query wanders the latent space
      qx = W / 2 + Math.sin(t * 0.37) * W * 0.36;
      qy = H * 0.42 + Math.sin(t * 0.53 + 1) * H * 0.26;
      on = 1;
    }
    updateQuery(qx, qy, on);

    if (!rm) {
      const tx = mouseIn ? ((mx / W) - 0.5) * 0.12 : Math.sin(t * 0.1) * 0.04;
      const ty = mouseIn ? ((my / H) - 0.5) * 0.08 : 0;
      group.rotation.y += (tx - group.rotation.y) * 0.04;
      group.rotation.x += (ty - group.rotation.x) * 0.04;
    }
    renderer.render(scene, camera);

    frames++;
    if (now - fpsT > 1000) { onFps?.(Math.round((frames * 1000) / (now - fpsT))); frames = 0; fpsT = now; }
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  let rt = 0;
  let lastW = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      // ignore mobile URL-bar height jitter
      if (hero.clientWidth === lastW && Math.abs(hero.clientHeight - H) < 120) return;
      lastW = hero.clientWidth;
      build(); uniforms.uMorph.value = 1; morphStart = performance.now() - 10000;
    }, 200);
  });

  return {
    async start() {
      if (running) return;
      running = true;
      try { await document.fonts.load('700 100px Geist'); } catch { /* fall back to system font */ }
      build();
      lastW = hero.clientWidth;
      morphStart = performance.now();
      frame();
    },
    stop() { cancelAnimationFrame(raf); running = false; },
  };
}
