import {
  profile, checkpoints, modelCards, expertise, publications, recognition, education, linkedinPosts, mediumProfile,
  principles, philosophy, interests, expertiseAreas,
} from '../content';
import { esc } from '../util';
import { allWriting, writingUrl, linkAttrs } from '../writing';

interface Chunk { id: string; title: string; text: string; href: string }

function buildCorpus(): Chunk[] {
  const c: Chunk[] = [
    { id: 'about', title: `About ${profile.fullName}`, text: profile.summary, href: '#about' },
    { id: 'approach', title: 'Approach to AI', text: `How I approach AI, my principles, philosophy and method: ${principles.map(([r, w]) => `${r} ${w}`).join(' ')} When is AI needed? When not to use an LLM.`, href: '#about' },
    { id: 'philosophy', title: 'Philosophy', text: `${philosophy} Research discipline, practical engineering judgement and a product mindset. Demo versus production.`, href: '#about' },
    { id: 'architecture', title: 'Architecture principle', text: 'Architecture philosophy: separate AI model inference from business logic, business rules, data access and application workflows. A layered, modular design so models can evolve independently of product logic. Proposed it; engineering adopted it across products, including generative AI. Design for change.', href: '#arch' },
    { id: 'nvidia', title: 'Technology evaluation · NVIDIA', text: 'After an NVIDIA technology conference, evaluated the NVIDIA computer vision ecosystem: TAO Toolkit, TensorRT and DeepStream. Proposed and drove adoption for model development, optimisation and edge video deployment, shortening model-development cycles across client deployments.', href: '#run' },
    { id: 'interests', title: 'Current interests', text: `Current interests: ${interests.join(', ')}. Moving AI from experimentation into reliable products.`, href: '#about' },
    { id: 'leadership', title: 'Leadership', text: 'Leadership and collaboration: lead the data science team, work across product, engineering and business stakeholders. Turn ambiguous requirements into a clear problem, a sound architecture and an execution path. Advocate test-driven development and golden-set validation for AI-assisted development. Team, management, mentoring.', href: '#about' },
    { id: 'contact', title: 'Contact', text: `Email ${profile.email}. LinkedIn, GitHub (@AhmadShaik and @labeldekho), Google Scholar and ORCID profiles. Based in ${profile.location}, open to conversations on enterprise AI leadership roles, hiring, collaboration.`, href: '#contact' },
  ];
  checkpoints.forEach((k, i) =>
    c.push({ id: `ckpt-${i}`, title: `${k.year} · ${k.role}`, text: `${k.role}, ${k.org}. ${k.logs.join('. ')}.`, href: '#run' }),
  );
  modelCards.forEach((m) =>
    c.push({
      id: m.id, title: `model card · ${m.name}`, href: `#card-${m.id}`,
      text: `${m.task}. ${m.summary} Architecture: ${m.architecture.join(', ')}. Deployment: ${m.deployment}. ` +
        (m.highlights ?? []).join('; ') + ' ' + m.metrics.map((x) => `${x.from != null ? `${x.from}${x.suffix ?? ''} to ` : ''}${x.prefix ?? ''}${x.value}${x.suffix ?? ''} ${x.label}`).join('; ') + '.',
    }),
  );
  expertiseAreas.forEach(([k, v], i) => c.push({ id: `area-${i}`, title: `expertise · ${k}`, text: `${k}: ${v}.`, href: '#about' }));
  Object.entries(expertise).forEach(([k, v]) => c.push({ id: `skills-${k}`, title: `skills · ${k}`, text: `${k} skills and tools: ${v.join(', ')}.`, href: '#about' }));
  publications.forEach((p, i) => c.push({ id: `pub-${i}`, title: `paper · ${p.venue}`, text: `${p.title}. Published in ${p.venue}. Research on steganography, reversible data hiding, image processing, information security.`, href: '#research' }));
  c.push({ id: 'awards', title: 'Recognition & talks', text: recognition.map((r) => `${r.what}, ${r.where} ${r.when}`).join('. ') + '. Speaking, conferences, awards.', href: '#research' });
  c.push({ id: 'edu', title: 'Education', text: education.map((e) => `${e.degree}, ${e.school}, ${e.year}`).join('. ') + '. Degrees, university, PhD thesis.', href: '#research' });
  allWriting.forEach((a, i) => c.push({ id: `post-${i}`, title: `article · ${a.title}`, text: `${a.summary} ${a.own ? 'Article on this site' : 'Medium article'}, blog post, writing (${a.date}). Topics: ${a.tags.join(', ')}.`, href: a.url }));
  linkedinPosts.forEach((p, i) => c.push({ id: `li-${i}`, title: `linkedin post · ${p.date}`, text: `${p.text} LinkedIn post.`, href: p.url }));
  return c;
}

const STOP = new Set('a an the of and or to in on for with is are was were be by at as it its this that what which who how does do did i you he his him me my your about any has have from into can'.split(' '));
const tok = (s: string) => s.toLowerCase().replace(/[^a-z0-9$%.+-]+/g, ' ').split(' ').map((w) => w.replace(/^[.-]+|[.-]+$/g, '')).filter((w) => w && !STOP.has(w));

class BM25 {
  docs: string[][]; df = new Map<string, number>(); avg: number;
  constructor(texts: string[]) {
    this.docs = texts.map(tok);
    this.avg = this.docs.reduce((a, d) => a + d.length, 0) / this.docs.length;
    for (const d of this.docs) for (const w of new Set(d)) this.df.set(w, (this.df.get(w) ?? 0) + 1);
  }
  score(q: string): number[] {
    const qs = tok(q), N = this.docs.length, k1 = 1.4, b = 0.75;
    return this.docs.map((d) => {
      let s = 0;
      for (const w of qs) {
        const f = d.filter((x) => x === w || (w.length > 4 && x.startsWith(w.slice(0, -1)))).length;
        if (!f) continue;
        const idf = Math.log(1 + (N - (this.df.get(w) ?? 0) + 0.5) / ((this.df.get(w) ?? 0) + 0.5));
        s += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.length) / this.avg)));
      }
      return s;
    });
  }
}

type Embedder = (t: string | string[], o: object) => Promise<{ tolist(): number[][] }>;

export function initAgent(opts: { setMode: (m: 'exec' | 'explorer') => void; openLab: (tab: string) => void }) {
  const dlg = document.getElementById('agent')!;
  const out = document.getElementById('agent-out')!;
  const form = document.getElementById('agent-form') as HTMLFormElement;
  const input = document.getElementById('agent-input') as HTMLInputElement;
  const pill = document.getElementById('agent-retriever')!;
  const corpus = buildCorpus();
  const bm25 = new BM25(corpus.map((c) => `${c.title} ${c.text}`));
  let embed: Embedder | null = null;
  let docVecs: number[][] | null = null;
  let loading = false;
  const hist: string[] = [];
  let hi = 0;
  let greeted = false;

  const print = (html: string, cls = 'a') => {
    out.insertAdjacentHTML('beforeend', `<div class="ln ${cls}">${html}</div>`);
    out.scrollTop = out.scrollHeight;
  };

  async function loadDense() {
    if (loading || embed) return;
    loading = true;
    pill.textContent = 'retriever: bm25 · loading MiniLM…';
    try {
      const { pipeline, env } = await import('@huggingface/transformers');
      env.allowLocalModels = false;
      const p = (await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8', device: 'wasm' })) as unknown as Embedder;
      const r = await p(corpus.map((c) => `${c.title}. ${c.text}`), { pooling: 'mean', normalize: true });
      docVecs = r.tolist();
      embed = p;
      pill.textContent = 'retriever: hybrid (bm25 + MiniLM)';
      pill.classList.add('acid');
    } catch (e) {
      console.warn('dense retriever unavailable', e);
      pill.textContent = 'retriever: bm25';
    } finally { loading = false; }
  }

  function open() {
    dlg.hidden = false;
    input.focus();
    if (!greeted) {
      greeted = true;
      print(`<span class="hl">ahmad-agent</span> v1.0 — I retrieve facts about Ahmad from an index of his work. Nothing is generated or made up.`);
      print(`try: <span class="cy">what has he done with LLMs?</span> · <span class="cy">computer vision experience</span> · <span class="cy">ls projects</span> · <span class="cy">help</span>`);
    }
    // Defer the ~25 MB model download until someone actually opens the console.
    if ('requestIdleCallback' in window) (window as any).requestIdleCallback(loadDense); else setTimeout(loadDense, 300);
  }
  function close() { dlg.hidden = true; }

  async function search(q: string) {
    const bm = bm25.score(q);
    const bmMax = Math.max(...bm, 1e-9);
    let dense: number[] | null = null;
    if (embed && docVecs) {
      const qv = (await embed(q, { pooling: 'mean', normalize: true })).tolist()[0];
      dense = docVecs.map((v) => v.reduce((a, x, i) => a + x * qv[i], 0));
    }
    const scored = corpus.map((c, i) => ({
      c,
      s: dense ? 0.4 * (bm[i] / bmMax) + 0.6 * Math.max(0, dense[i]) : bm[i] / bmMax,
    })).sort((a, b) => b.s - a.s);
    const top = scored.slice(0, 3).filter((x) => x.s > (dense ? 0.25 : 0.05));
    if (!top.length) {
      print(`no confident match. try <span class="cy">help</span>, or ask about LLMs, vision, team, research, or contact.`);
      return;
    }
    const qt = new Set(tok(q));
    for (const { c, s } of top) {
      const sents = c.text.split(/(?<=[.;])\s+/);
      const best = sents.map((t) => ({ t, k: tok(t).filter((w) => qt.has(w)).length })).sort((a, b) => b.k - a.k)[0].t;
      print(`<div class="res"><span class="score">[${s.toFixed(2)}]</span> <span class="hl">${esc(c.title)}</span>\n${esc(best.length > 260 ? best.slice(0, 257) + '…' : best)}\n${c.href.startsWith('http') ? `<a href="${c.href}" target="_blank" rel="noopener">→ read it ↗</a>` : `<a href="${c.href}" data-jump>→ jump to section</a>`}</div>`);
    }
  }

  const L = profile.links;
  const commands: Record<string, (args: string[]) => void | Promise<void>> = {
    help: () => print(
      ['<span class="hl">commands</span>',
        '  whoami            one-paragraph summary',
        '  ls projects       list model cards',
        '  cat &lt;project&gt;     details, e.g. cat procurement',
        '  skills            the feature store',
        '  pubs | awards     research & recognition',
        '  posts | medium    articles & posts',
        '  lab [xray|stego|extract]     open an experiment',
        '  contact           how to reach Ahmad',
        '  linkedin | scholar | orcid | github | github2   open profile',
        '  exec | explorer   switch view mode',
        '  clear             clear screen',
        '  …or just ask a question in plain English.'].join('\n')),
    whoami: () => print(esc(profile.summary)),
    ls: () => print(modelCards.map((m) => `<span class="cy">${m.id.padEnd(14)}</span>${esc(m.name)}  <span class="hl">[${m.status}]</span>`).join('\n')),
    cat: ([id]) => {
      const m = modelCards.find((x) => x.id === id || x.name === id);
      if (!m) return print(`cat: ${esc(id ?? '')}: no such project. try <span class="cy">ls projects</span>`, 'wr');
      print(`<span class="hl">${esc(m.name)}</span> — ${esc(m.task)}\n${esc(m.summary)}\n${(m.highlights ?? []).map((h) => `  • ${esc(h)}`).concat(m.metrics.map((x) => `  • ${x.from != null ? `${x.from}${x.suffix ?? ''} → ` : ''}${x.prefix ?? ''}${x.value.toLocaleString()}${x.suffix ?? ''} ${esc(x.label)}`)).join('\n')}`);
    },
    skills: () => print(Object.entries(expertise).map(([k, v]) => `<span class="cy">${esc(k)}</span>: ${v.map(esc).join(', ')}`).join('\n')),
    pubs: () => print(publications.map((p, i) => `[${i + 1}] ${esc(p.title)}\n    <span class="cy">${esc(p.venue)}</span>`).join('\n') + `\n<a href="${L.scholar}" target="_blank" rel="noopener">→ Google Scholar</a>`),
    posts: () => print(allWriting.map((x) => `<span class="cy">${x.date}</span> <a href="${x.url}"${linkAttrs(x)}>${esc(x.title)}</a>`).join('\n') + `\n<a href="${writingUrl}">→ all writing</a> · <a href="${mediumProfile}" target="_blank" rel="noopener">Medium</a> · <a href="${L.linkedin}/recent-activity/all/" target="_blank" rel="noopener">LinkedIn posts</a>`),
    medium: () => { window.open(mediumProfile, '_blank', 'noopener'); print('opening medium ↗'); },
    awards: () => print(recognition.map((r) => `★ ${esc(r.what)} — ${esc(r.where)} (${esc(r.when)})`).join('\n')),
    contact: () => print(`email    <a href="mailto:${profile.email}">${profile.email}</a>\nlinkedin <a href="${L.linkedin}" target="_blank" rel="noopener">${L.linkedin}</a>\nscholar  <a href="${L.scholar}" target="_blank" rel="noopener">Google Scholar</a>\norcid    <a href="${L.orcid}" target="_blank" rel="noopener">${L.orcid}</a>`),
    linkedin: () => { window.open(L.linkedin, '_blank', 'noopener'); print('opening linkedin ↗'); },
    scholar: () => { window.open(L.scholar, '_blank', 'noopener'); print('opening google scholar ↗'); },
    orcid: () => { window.open(L.orcid, '_blank', 'noopener'); print('opening orcid ↗'); },
    github: () => {
      window.open(L.github, '_blank', 'noopener');
      print('opening github.com/AhmadShaik ↗ · also: github.com/labeldekho (type github2)');
    },
    github2: () => { window.open(L.github2, '_blank', 'noopener'); print('opening github.com/labeldekho ↗'); },
    exec: () => { close(); opts.setMode('exec'); },
    explorer: () => { close(); opts.setMode('explorer'); },
    lab: ([t]) => { close(); opts.openLab(t || 'extract'); },
    stego: () => { close(); opts.openLab('stego'); },
    xray: () => { close(); opts.openLab('xray'); },
    clear: () => { out.innerHTML = ''; },
    exit: () => close(),
    sudo: (a) => print(a.join(' ').includes('hire')
      ? `<span class="hl">[sudo] permission granted.</span> Drafting offer letter… just kidding — <a href="mailto:${profile.email}?subject=Let's%20talk">email Ahmad</a> and make it real.`
      : `ahmad is not in the sudoers file. This incident will be reported.`, 'wr'),
    rm: () => print('nice try. this site is immutable — like a well-versioned dataset.', 'wr'),
  };

  async function run(raw: string) {
    const line = raw.trim();
    if (!line) return;
    print(esc(line), 'u');
    hist.push(line); hi = hist.length;
    const [cmd, ...args] = line.split(/\s+/);
    const c = commands[cmd.toLowerCase()];
    if (c && (args.length < 4)) { await c(cmd === 'ls' ? [] : args); return; }
    await search(line);
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; run(v); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] ?? ''; e.preventDefault(); }
  });
  out.addEventListener('click', (e) => { if ((e.target as HTMLElement).matches('[data-jump]')) close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
  document.getElementById('agent-close')!.addEventListener('click', close);
  document.getElementById('agent-open')!.addEventListener('click', open);
  window.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.hidden ? open() : close(); }
    else if (e.key === '/' && !typing && dlg.hidden) { e.preventDefault(); open(); }
    else if (e.key === 'Escape' && !dlg.hidden) close();
  });
}
