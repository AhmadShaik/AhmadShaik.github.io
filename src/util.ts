export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector(sel) as T;

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function fmt(v: number, decimals = 0): string {
  return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Animate number inside el from 0 → target once it scrolls into view. */
export function countUp(el: HTMLElement, target: number, decimals = 0, prefix = '', suffix = '', from = 0) {
  const render = (v: number) => (el.textContent = `${prefix}${fmt(v, decimals)}${suffix}`);
  if (reducedMotion()) return render(target);
  render(from);
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now();
      const dur = 1400;
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        render(from + (target - from) * e);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { threshold: 0.4 },
  );
  io.observe(el);
}

export function revealOnScroll(root: ParentNode = document) {
  const els = root.querySelectorAll<HTMLElement>('.reveal:not(.in)');
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    },
    { threshold: 0.12 },
  );
  els.forEach((el) => io.observe(el));
}
