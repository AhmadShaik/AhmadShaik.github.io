import { checkpoints } from '../content';
import { $, esc, reducedMotion } from '../util';

const NS = 'http://www.w3.org/2000/svg';

// Deterministic PRNG so the "training noise" is the same on every visit.
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lossAt(x: number): number {
  // Piecewise-cosine interpolation between checkpoint losses (monotone, smooth).
  const pts = [{ step: 0, loss: 2.45 }, ...checkpoints, { step: 1, loss: 0.19 }];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (x >= a.step && x <= b.step) {
      const t = (x - a.step) / (b.step - a.step || 1);
      const s = (1 - Math.cos(Math.PI * t)) / 2;
      return a.loss + (b.loss - a.loss) * s;
    }
  }
  return pts[pts.length - 1].loss;
}

export function initRun() {
  const section = $('#run');
  const svg = $('#run-chart') as unknown as SVGSVGElement;
  const xaxis = $('#run-xaxis');
  const epochEl = $('#run-epoch');
  const head = $('#run-panel-head');
  const roleEl = $('#run-role');
  const orgEl = $('#run-org');
  const logsEl = $('#run-logs');

  const N = 420;
  const rnd = mulberry32(42);
  const raw: number[] = [];
  for (let i = 0; i <= N; i++) {
    const x = i / N;
    const base = lossAt(x);
    const noise = (rnd() - 0.5) * 0.34 * base + (rnd() < 0.02 ? rnd() * 0.25 * base : 0);
    raw.push(Math.max(0.05, base + noise));
  }

  let rawPath: SVGPathElement, emaPath: SVGPathElement, rawLen = 0, emaLen = 0;
  let marks: SVGGElement[] = [];
  let W = 1000, H = 520;

  function build() {
    const r = svg.getBoundingClientRect();
    W = Math.max(300, r.width); H = Math.max(160, r.height);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';
    const pad = { l: 34, r: 12, t: 12, b: 8 };
    const X = (x: number) => pad.l + x * (W - pad.l - pad.r);
    const Y = (l: number) => pad.t + (1 - l / 2.6) * (H - pad.t - pad.b);

    // grid
    for (const l of [0.5, 1.0, 1.5, 2.0, 2.5]) {
      const g = document.createElementNS(NS, 'line');
      g.setAttribute('x1', String(pad.l)); g.setAttribute('x2', String(W - pad.r));
      g.setAttribute('y1', String(Y(l))); g.setAttribute('y2', String(Y(l)));
      g.setAttribute('stroke', 'rgba(220,255,230,0.07)');
      svg.appendChild(g);
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', '2'); t.setAttribute('y', String(Y(l) + 4));
      t.setAttribute('fill', '#56605b'); t.setAttribute('font-size', '10'); t.setAttribute('font-family', 'Geist Mono, monospace');
      t.textContent = l.toFixed(1);
      svg.appendChild(t);
    }

    let d = '', de = '', ema = raw[0];
    raw.forEach((v, i) => {
      ema = i === 0 ? v : ema * 0.93 + v * 0.07;
      const x = X(i / N);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)},${Y(v).toFixed(1)}`;
      de += `${i ? 'L' : 'M'}${x.toFixed(1)},${Y(ema).toFixed(1)}`;
    });
    rawPath = document.createElementNS(NS, 'path');
    rawPath.setAttribute('d', d);
    rawPath.setAttribute('fill', 'none');
    rawPath.setAttribute('stroke', 'rgba(90,174,224,0.35)');
    rawPath.setAttribute('stroke-width', '1');
    emaPath = document.createElementNS(NS, 'path');
    emaPath.setAttribute('d', de);
    emaPath.setAttribute('fill', 'none');
    emaPath.setAttribute('stroke', '#36b6a0');
    emaPath.setAttribute('stroke-width', '2.2');
    emaPath.setAttribute('stroke-linecap', 'round');
    emaPath.style.filter = 'drop-shadow(0 0 3px rgba(54,182,160,0.35))';
    svg.append(rawPath, emaPath);
    rawLen = rawPath.getTotalLength();
    emaLen = emaPath.getTotalLength();
    rawPath.style.strokeDasharray = `${rawLen}`;
    emaPath.style.strokeDasharray = `${emaLen}`;

    marks = checkpoints.map((c, i) => {
      const g = document.createElementNS(NS, 'g');
      const x = X(c.step);
      // find smoothed y at this step
      const idx = Math.round(c.step * N);
      let e = raw[0];
      for (let k = 1; k <= idx; k++) e = e * 0.93 + raw[k] * 0.07;
      const y = Y(e);
      g.innerHTML = `
        <line x1="${x}" x2="${x}" y1="${pad.t}" y2="${H - pad.b}" stroke="rgba(54,182,160,0.18)" stroke-dasharray="3 4"/>
        <circle cx="${x}" cy="${y}" r="9" fill="rgba(54,182,160,0.12)"/>
        <circle cx="${x}" cy="${y}" r="4.5" fill="#080d18" stroke="#36b6a0" stroke-width="2"/>
        <text x="${x + 8}" y="${pad.t + 12 + (i % 2) * 14}" fill="#86918b" font-size="10" font-family="Geist Mono, monospace">ckpt-${i}</text>`;
      g.style.opacity = '0';
      g.style.transition = 'opacity .4s';
      g.style.cursor = 'pointer';
      g.addEventListener('click', () => jumpTo(i));
      svg.appendChild(g);
      return g;
    });

    xaxis.innerHTML = checkpoints
      .map((c, i) => (W < 640 && i % 2 ? '' : `<span style="left:${(X(c.step) / W) * 100}%">${esc(c.year.replace(' →', ''))}</span>`))
      .join('');
    update(true);
  }

  let active = -1;
  function show(i: number) {
    if (i === active) return;
    active = i;
    const c = checkpoints[Math.max(0, i)];
    head.innerHTML = `<span>checkpoint ${Math.max(0, i)} · ${esc(c.year)}</span><span>loss ${c.loss.toFixed(2)}</span>`;
    roleEl.textContent = c.role;
    orgEl.innerHTML = `${esc(c.org)}<span class="run-scope mono">scope: ${esc(c.scope)}</span>`;
    logsEl.innerHTML = c.logs.map((l, k) => `<li style="animation-delay:${k * 0.09}s">${esc(l)}</li>`).join('');
    epochEl.textContent = `epoch ${Math.max(0, i) + 1} / ${checkpoints.length}`;
  }

  function progress(): number {
    const r = section.getBoundingClientRect();
    const total = section.offsetHeight - window.innerHeight;
    return Math.min(1, Math.max(0, -r.top / total));
  }

  function jumpTo(i: number) {
    const total = section.offsetHeight - window.innerHeight;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + total * Math.min(1, checkpoints[i].step / 0.98 + 0.005), behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  function update(force = false) {
    const p = reducedMotion() ? 1 : progress() * 0.98 + 0.02;
    rawPath.style.strokeDashoffset = String(rawLen * (1 - p));
    emaPath.style.strokeDashoffset = String(emaLen * (1 - p));
    let idx = 0;
    checkpoints.forEach((c, i) => {
      const on = p >= c.step - 0.005;
      marks[i].style.opacity = on ? '1' : '0';
      if (on) idx = i;
    });
    if (force) active = -1;
    show(reducedMotion() ? checkpoints.length - 1 : idx);
  }

  let raf = 0;
  window.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => update());
  }, { passive: true });
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(build, 150); });
  build();
}
