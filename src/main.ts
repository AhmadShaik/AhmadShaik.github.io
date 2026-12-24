import './styles.css';
import { runBoot } from './sections/boot';
import { initHero } from './sections/hero';
import { initRun } from './sections/run';
import { renderHero, renderAbout, renderModels, renderResearch, renderWriting, renderContact } from './sections/static';
import { initAgent } from './sections/agent';
import { initExtract } from './lab/extract';
import { initStego } from './lab/stego';
import { initXray } from './lab/xray';
import { revealOnScroll } from './util';

const root = document.documentElement;
type Mode = 'exec' | 'explorer';

// ---------- render content ----------
renderHero();
renderAbout();
renderModels();
renderResearch();
renderWriting();
renderContact();
// The Executive page is already in the HTML (see scripts/site-pages.ts).
document.getElementById('exec-print')!.addEventListener('click', () => window.print());

// ---------- view mode ----------
let hero: ReturnType<typeof initHero> | null = null;
let runReady = false;
function setMode(m: Mode, remember = true) {
  if (m === 'exec') root.dataset.mode = 'exec'; else delete root.dataset.mode;
  // Only an explicit toggle is remembered, so Executive stays the default for a deep link into Explorer.
  if (remember) try { localStorage.setItem('mode', m); } catch { /* ignore */ }
  document.querySelectorAll<HTMLButtonElement>('[data-set-mode]').forEach((b) => {
    if (b.closest('.mode-toggle')) b.setAttribute('aria-pressed', String(b.dataset.setMode === m));
  });
  history.replaceState(null, '', location.pathname);
  if (m === 'explorer') startExplorer(); else xray.stop();
  window.scrollTo({ top: 0 });
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const b = t.closest<HTMLElement>('[data-set-mode]');
  if (b) setMode(b.dataset.setMode as Mode);
  // Executive page → a specific place in Explorer
  const x = t.closest<HTMLElement>('[data-explore]');
  if (x) {
    const sel = x.dataset.explore!;
    setMode('explorer', false);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) return;
      if (el instanceof HTMLDetailsElement) el.open = true;
      el.classList.add('in');
      el.scrollIntoView({ block: sel.startsWith('#card-') ? 'center' : 'start' });
    });
  }
  if (t.closest('[data-open-agent]')) document.getElementById('agent-open')!.click();
});

// ---------- small-screen menu ----------
const menuBtn = document.getElementById('menu-open')!;
function setMenu(open: boolean) {
  root.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
}
menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('.nav a') || !t.closest('.topbar')) setMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !root.classList.contains('menu-open')) return;
  setMenu(false);
  menuBtn.focus();
});

// ---------- lab ----------
const tabs = ['extract', 'xray', 'stego'] as const;
initExtract(document.getElementById('lab-extract')!);
const xray = initXray(document.getElementById('lab-xray')!);
const stego = initStego(document.getElementById('lab-stego')!);
let stegoShown = false;
function openTab(t: string) {
  const name = (tabs as readonly string[]).includes(t) ? t : 'extract';
  tabs.forEach((x) => {
    document.getElementById(`tab-${x}`)!.setAttribute('aria-selected', String(x === name));
    document.getElementById(`lab-${x}`)!.hidden = x !== name;
  });
  if (name === 'xray') xray.show(); else xray.stop();
  if (name === 'stego' && !stegoShown) { stegoShown = true; requestAnimationFrame(() => stego.show()); }
}
tabs.forEach((t) => document.getElementById(`tab-${t}`)!.addEventListener('click', () => openTab(t)));
document.querySelector('.lab-tabs')!.addEventListener('keydown', (e) => {
  const k = (e as KeyboardEvent).key;
  if (k !== 'ArrowRight' && k !== 'ArrowLeft') return;
  const cur = tabs.findIndex((t) => document.getElementById(`tab-${t}`)!.getAttribute('aria-selected') === 'true');
  const next = tabs[(cur + (k === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
  openTab(next);
  document.getElementById(`tab-${next}`)!.focus();
});
function openLab(t: string) {
  if (root.dataset.mode === 'exec') setMode('explorer', false);
  openTab(t);
  document.getElementById('lab')!.scrollIntoView({ behavior: 'smooth' });
}
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('[data-open-stego]')) { e.preventDefault(); openLab('stego'); }
});
// stop the camera (and the preview's render loop) when the lab scrolls away
new IntersectionObserver(([e]) => {
  const active = !document.getElementById('lab-xray')!.hidden;
  if (!e.isIntersecting) xray.stop(); else if (active) xray.show();
}).observe(document.getElementById('lab')!);

// ---------- agent ----------
initAgent({ setMode, openLab });

// ---------- status bar + nav ----------
const sbSection = document.getElementById('sb-section')!;
const sbFps = document.getElementById('sb-fps')!;
const navLinks = [...document.querySelectorAll<HTMLAnchorElement>('.nav a')];
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const id = e.target.id === 'top' ? 'hero' : e.target.id;
      sbSection.textContent = `section: ${id}`;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
document.querySelectorAll('#explorer > section').forEach((s) => io.observe(s));

// ---------- start ----------
function startExplorer() {
  if (!hero) hero = initHero((fps) => (sbFps.textContent = `fps: ${fps}`));
  hero.start();
  if (!runReady) { runReady = true; initRun(); }
  revealOnScroll();
}

document.querySelectorAll<HTMLButtonElement>('.mode-toggle [data-set-mode]').forEach((b) =>
  b.setAttribute('aria-pressed', String(b.dataset.setMode === (root.dataset.mode === 'exec' ? 'exec' : 'explorer'))),
);

if (root.dataset.mode !== 'exec') {
  // Start the particle morph as the boot overlay fades out.
  runBoot().then(() => startExplorer());
} else {
  runBoot();
}
