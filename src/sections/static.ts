import {
  profile, headline, modelCards, publications, recognition, education, checkpoints,
  mediumProfile, linkedinPosts, principles, philosophy, interests, archLayers, archModels, pillars, outcomes, caseStudies,
} from '../content';
import type { Metric, ModelCard } from '../content';
import { $, esc, countUp, fmt } from '../util';
import { allWriting, writingUrl, linkAttrs } from '../writing';

const statusPill: Record<string, string> = {
  production: 'acid', pilot: 'cyan', platform: 'cyan', shipped: '',
};

export function renderHero() {
  $('#hero-lede').textContent =
    'Principal Data Scientist leading a data science team that builds digital workers — agentic systems that read ' +
    'complex business and regulatory documents. Before that: computer vision on 150+ factory cameras. Before that: a PhD in hiding data inside images.';
  const dl = $('#hero-stats');
  dl.innerHTML = headline
    .map((h, i) => `<div><dd data-i="${i}">0</dd><dt>${esc(h.label)}</dt></div>`)
    .join('');
  headline.forEach((h, i) =>
    countUp(dl.querySelector(`[data-i="${i}"]`)!, h.value, h.decimals ?? 0, h.prefix ?? '', h.suffix ?? ''),
  );
}

export function renderAbout() {
  const rules = principles
    .map(
      ([rule, why], i) =>
        `<li${i === 2 ? ' class="link"' : ''}><span class="n">${i + 1}.</span> <span class="r">${esc(rule)}</span>` +
        `${i === 2 ? ' <a href="#arch" class="see">↓ see it</a>' : ''}<span class="c"># ${esc(why)}</span></li>`,
    )
    .join('');
  $('#sysprompt').innerHTML = `<div class="sp-bar mono"><span>system_prompt.md</span><span class="pill">tokens: ${principles.flat().join(' ').split(/\s+/).length * 4 / 3 | 0}</span></div>
<pre class="sp-body mono"><span class="t">&lt;|system|&gt;</span>
You are <span class="k">${esc(profile.fullName)}</span>, ${esc(profile.title)}.
PhD, image processing &amp; information security · 8+ years in applied AI.
Task: turn research and new technology into AI that works
in real business environments.

<span class="h">## Rules</span>
<ol>${rules}</ol>
<span class="t">&lt;|end|&gt;</span><span class="cursor">▍</span></pre>`;
  $('#about-lede').innerHTML =
    'Research taught me to investigate the problem, compare methods and validate results. I took that into industry: ' +
    'image classification and detection first, then production vision at scale, then <b>SLMs, LLMs, RAG and agents</b> ' +
    'once they were ready. Today I lead a data science team, and spend my time turning broad, ambiguous requirements into ' +
    'a clear problem, a sound architecture and a plan a team can deliver.';
  $('#philosophy').innerHTML = `“${esc(philosophy)}”`;
  $('#interests').innerHTML = interests.map((t) => `<span class="pill">${esc(t)}</span>`).join('');

  const arch = $('#arch');
  arch.innerHTML = `
    <div class="arch-copy">
      <h3>Design for change: <em>swap the model, keep the product.</em></h3>
      <p>Model inference sits behind its own interface, apart from business rules, data access and workflows. I pushed for this
      layering so models and AI services can evolve without touching product logic. Engineering adopted it across products,
      including the generative-AI ones. Swap in any model below: nothing above the line has to change.</p>
      <button class="btn ghost small" type="button" id="arch-swap">⟳ swap the model</button>
      <p class="mono arch-era" id="arch-era"></p>
    </div>
    <div class="arch-stack" aria-live="polite">
      ${archLayers.map((l) => `<div class="layer"><span>${esc(l)}</span><i class="ok mono">unchanged ✓</i></div>`).join('')}
      <div class="contract mono">── inference api ──</div>
      <div class="layer model" id="arch-model"></div>
    </div>`;
  const modelEl = $('#arch-model');
  const eraEl = $('#arch-era');
  let i = 0;
  const show = (animate: boolean) => {
    const m = archModels[i];
    modelEl.innerHTML = `<span>${esc(m.name)}</span><i class="mono">${esc(m.run)}</i>`;
    eraEl.textContent = `model ${i + 1}/${archModels.length} · layers above: 0 changes`;
    if (animate) {
      arch.classList.remove('swapped');
      void arch.offsetWidth; // restart the animation
      arch.classList.add('swapped');
    }
  };
  const next = () => { i = (i + 1) % archModels.length; show(true); };
  show(false);
  let timer = 0;
  $('#arch-swap').addEventListener('click', () => { window.clearInterval(timer); timer = 0; next(); });
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) timer = window.setInterval(next, 2600);
      if (!e.isIntersecting && timer) { window.clearInterval(timer); timer = 0; }
    }, { threshold: 0.5 }).observe(arch);
  }
}

const metricText = (mt: Metric) => `${mt.prefix ?? ''}${fmt(mt.value, mt.decimals ?? 0)}${mt.suffix ?? ''}`;

// Featured cards show supporting numbers up front (one if the headline is a before → after pair); compact cards none.
const supporting = (m: ModelCard) =>
  m.featured && m.metrics.length ? m.metrics.filter((_, i) => i !== m.lead).slice(0, m.metrics[m.lead].from != null ? 1 : 2) : [];

function modelCardHtml(m: ModelCard): string {
  const lead = m.metrics[m.lead];
  const support = supporting(m);
  const headline = lead
    ? `<div><div class="lead-v">${lead.from != null ? `<s>${fmt(lead.from, lead.decimals ?? 0)}${lead.suffix ?? ''} →</s>` : ''}<span data-count="lead">0</span></div>
          <div class="lead-l">${esc(lead.label)}</div></div>
          ${support.map((mt, i) => `<div class="lead-2"><b data-count="s${i}">0</b><span>${esc(mt.label)}</span></div>`).join('')}`
    : `<ul class="mcard-hl">${(m.highlights ?? []).map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`;
  const evalRow = m.metrics.length
    ? m.metrics.map((mt) => `${mt.from != null ? `${fmt(mt.from, mt.decimals ?? 0)}${mt.suffix ?? ''} → ` : ''}<b>${metricText(mt)}</b> ${esc(mt.label)}`).join('<br/>')
    : esc(m.evaluation ?? '');
  return `
    <details class="mcard reveal${m.featured ? ' featured' : ''}" id="card-${m.id}">
      <summary>
        <div class="mcard-top">
          <h3 class="mcard-name">${esc(m.name)}</h3>
          <span class="pill ${statusPill[m.status]}">● ${m.status}</span>
        </div>
        <p class="mcard-task">${esc(m.task)}</p>
        <div class="mcard-lead">
          ${headline}
        </div>
        <span class="mcard-more mono"><span class="open-txt">read model card</span><span class="close-txt">collapse</span> <i>+</i></span>
      </summary>
      <div class="mcard-body">
        <p class="sum">${esc(m.summary)}</p>
        <table>
          <tr><th>architecture</th><td>${m.architecture.map(esc).join(' · ')}</td></tr>
          <tr><th>deployment</th><td>${esc(m.deployment)}</td></tr>
          <tr><th>period</th><td>${esc(m.version)}</td></tr>
          <tr><th>eval</th><td>${evalRow}</td></tr>
        </table>
        <div class="tags">${m.tags.map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</div>
      </div>
    </details>`;
}

export function renderModels() {
  const featured = modelCards.filter((m) => m.featured);
  const earlier = modelCards.filter((m) => !m.featured);
  $('#card-grid').innerHTML = `
    <div class="cards-label mono">now · in pilots with clients</div>
    <div class="cards-featured">${featured.map(modelCardHtml).join('')}</div>
    <div class="cards-label mono">earlier · vision products & platform</div>
    <div class="cards-compact">${earlier.map(modelCardHtml).join('')}</div>`;

  modelCards.forEach((m) => {
    const card = $(`#card-${m.id}`);
    const lead = m.metrics[m.lead];
    if (!lead) return;
    countUp(card.querySelector('[data-count="lead"]')!, lead.value, lead.decimals ?? 0, lead.prefix ?? '', lead.suffix ?? '', lead.from ?? 0);
    if (m.featured)
      supporting(m).forEach((mt, i) =>
        countUp(card.querySelector(`[data-count="s${i}"]`)!, mt.value, mt.decimals ?? 0, mt.prefix ?? '', mt.suffix ?? ''),
      );
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

export function renderResearch() {
  $('#pubs').innerHTML =
    publications
      .map(
        (p, i) => `<article class="pub reveal">
      <div class="pub-idx">[${i + 1}]</div>
      <div>
        <h4>${esc(p.title)}</h4>
        <div class="venue">${esc(p.venue)}</div>
        <div class="auth">${esc(p.authors)}</div>
        <div class="tags">${p.keywords.map((k) => `<span class="pill">${esc(k)}</span>`).join('')}</div>
      </div>
    </article>`,
      )
      .join('') +
    `<div class="pub-links reveal">
      <a class="btn ghost small" href="${profile.links.scholar}" target="_blank" rel="noopener">Google Scholar ↗</a>
      <a class="btn ghost small" href="${profile.links.orcid}" target="_blank" rel="noopener">ORCID ↗</a>
      <a class="btn ghost small" href="#lab" data-open-stego>Try the PhD in your browser →</a>
    </div>`;

  $('#awards').innerHTML = `<h4>recognition</h4><ul class="list-rows">${recognition
    .map((r) => `<li><span>${esc(r.what)}<small>${esc(r.where)}</small></span><span>${esc(r.when)}</span></li>`)
    .join('')}</ul>`;
  $('#awards').classList.add('reveal');

  $('#edu').innerHTML = `<h4>education</h4><ul class="list-rows">${education
    .map((e) => `<li><span>${esc(e.degree)}<small>${esc(e.school)}</small></span><span>${esc(e.year)}</span></li>`)
    .join('')}</ul>`;
  $('#edu').classList.add('reveal');
}

const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function renderWriting() {
  const hash = (url: string) => {
    const m = url.match(/-([0-9a-f]{10,12})$/)?.[1];
    if (m) return m.slice(0, 7);
    let h = 5381; // stable short hash for posts on this site
    for (const ch of url) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
    return h.toString(16).padStart(7, '0').slice(0, 7);
  };
  const articles = allWriting;
  $('#medium-log').innerHTML = `
    <div class="log-head"><span>$ git log --source=<b>site,medium</b></span><span><a href="${writingUrl}">all writing →</a> · <a href="${mediumProfile}" target="_blank" rel="noopener">medium ↗</a></span></div>
    ${articles
      .map(
        (a, i) => `<a class="log-item${i >= 5 ? ' extra' : ''}" href="${a.url}"${linkAttrs(a)} title="${esc(a.summary)}">
        <span class="log-hash">${hash(a.url)}</span>
        <span class="log-title">${esc(a.title)}</span>
        <span class="log-meta">${fmtDate(a.date)} · ${a.minutes} min</span>
      </a>`,
      )
      .join('')}
    ${articles.length > 5 ? `<button class="log-more mono" type="button" aria-expanded="false">show all ${articles.length} ↓</button>` : ''}`;
  const more = document.querySelector<HTMLButtonElement>('#medium-log .log-more');
  more?.addEventListener('click', () => {
    const open = $('#medium-log').classList.toggle('all');
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'show fewer ↑' : `show all ${articles.length} ↓`;
  });
  $('#medium-log').classList.add('reveal');

  const posts = linkedinPosts
    .map(
      (p) => `<a class="panel li-card reveal" href="${p.url}" target="_blank" rel="noopener">
      <span class="mono">linkedin · ${fmtDate(p.date)}</span>
      <p>${esc(p.text)}</p>
      ${p.tags?.length ? `<div class="tags">${p.tags.map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</div>` : ''}
    </a>`,
    )
    .join('');
  $('#linkedin-posts').innerHTML = `${posts}
    <div class="panel li-follow reveal">
      <h4 class="mono" style="font-weight:400;font-size:12px;color:var(--acid)">feed/linkedin</h4>
      <p>${linkedinPosts.length ? 'More posts' : 'Posts'} on enterprise AI, digital workers, and leading data science teams.</p>
      <a class="btn ghost small" href="${profile.links.linkedin}/recent-activity/all/" target="_blank" rel="noopener">Read on LinkedIn ↗</a>
    </div>`;
}

export function renderContact() {
  const L = profile.links;
  $('#endpoint').innerHTML = `
  <pre class="code reveal"><span class="c"># one request is all it takes</span>
<span class="m">POST</span> /v1/hire-ahmad
<span class="k">Content-Type</span>: application/json

{
  <span class="k">"role"</span>: <span class="s">"Head of AI / Principal DS / Advisor"</span>,
  <span class="k">"problem"</span>: <span class="s">"documents nobody wants to read"</span>,
  <span class="k">"stack"</span>: [<span class="s">"llms"</span>, <span class="s">"agents"</span>, <span class="s">"vision"</span>]
}

<span class="c"># ← 200 OK · latency: ~24h</span>
{
  <span class="k">"status"</span>: <span class="s">"let's talk"</span>,
  <span class="k">"reply_to"</span>: <a href="mailto:${profile.email}">"${profile.email}"</a>
}</pre>
  <div class="contact-links reveal">
    <a class="clink" href="mailto:${profile.email}"><b>Email</b><span>${esc(profile.email)}</span></a>
    <a class="clink" href="${L.linkedin}" target="_blank" rel="noopener"><b>LinkedIn</b><span>in/ahmad-shaik-phd ↗</span></a>
    <a class="clink" href="${L.github}" target="_blank" rel="noopener"><b>GitHub</b><span>@AhmadShaik ↗</span></a>
    <a class="clink" href="${L.github2}" target="_blank" rel="noopener"><b>GitHub</b><span>@labeldekho ↗</span></a>
    <a class="clink" href="${L.scholar}" target="_blank" rel="noopener"><b>Google Scholar</b><span>publications & citations ↗</span></a>
    <a class="clink" href="${L.orcid}" target="_blank" rel="noopener"><b>ORCID</b><span>0000-0002-9294-5356 ↗</span></a>
  </div>`;
  $('#year').textContent = String(new Date().getFullYear());
}

export function renderExec() {
  const L = profile.links;
  const kpi = (h: (typeof headline)[number]) => `${h.prefix ?? ''}${fmt(h.value, h.decimals ?? 0)}${h.suffix ?? ''}`;
  const head = (id: string, idx: string, kicker: string, title: string, sub = '') => `
    <header class="xs-head" id="${id}">
      <span class="mono xs-k">${idx} · ${kicker}</span>
      <h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}
    </header>`;
  const jobs = checkpoints.filter((c) => !c.role.startsWith('BTech')).reverse();
  const latest = allWriting.slice(0, 3);

  $('#exec').innerHTML = `
  <section class="xh">
    <div class="xh-grid">
    <div class="xh-text">
    <p class="mono xh-eyebrow"><span class="dot live"></span> ${esc(profile.location)} · open to conversations</p>
    <h1>${esc(profile.fullName)}</h1>
    <p class="xh-pos">AI Strategy &amp; <em>Transformation</em> Leader</p>
    <p class="mono xh-focus">${esc(profile.focus)}</p>
    <p class="xh-value">${esc(profile.valueProp)}</p>
    <p class="xh-now">${esc(profile.current)}</p>
    <div class="xh-cta">
      <a class="btn primary" href="mailto:${profile.email}?subject=Let%27s%20talk">Start a conversation</a>
      <a class="btn ghost" href="#x-cases">See the case studies</a>
      <button class="btn ghost" type="button" data-explore="#lab">Explore the lab →</button>
    </div>
    </div>
    <picture class="xh-photo">
      <source srcset="${import.meta.env.BASE_URL}images/portrait.webp" type="image/webp" />
      <img src="${import.meta.env.BASE_URL}images/portrait.jpg" width="640" height="800" alt="Portrait of ${esc(profile.fullName)}" fetchpriority="high" decoding="async" />
    </picture>
    </div>
    <dl class="xh-kpis">${headline.map((h) => `<div><dd>${kpi(h)}</dd><dt>${esc(h.label)}</dt></div>`).join('')}</dl>
  </section>

  <section class="xs">
    ${head('x-leadership', '01', 'leadership', 'AI leadership &amp; transformation', 'Four things I do for an organisation, each with the evidence behind it.')}
    <div class="pillars">${pillars
      .map(
        (p, i) => `<article class="pillar">
          <span class="mono pillar-n">0${i + 1}</span>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.what)}</p>
          <ul>${p.proof.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </article>`,
      )
      .join('')}</div>
  </section>

  <section class="xs">
    ${head('x-outcomes', '02', 'outcomes', 'Selected outcomes', 'What I did, what it shows, and my exact part in it.')}
    <div class="outcomes" role="table" aria-label="Selected outcomes">
      <div class="o-row o-head mono" role="row"><span role="columnheader">evidence</span><span role="columnheader">what it shows</span><span role="columnheader">my part</span></div>
      ${outcomes
        .map((o) => `<div class="o-row" role="row"><span role="cell">${esc(o.evidence)}</span><span role="cell" class="o-m">${esc(o.meaning)}</span><span role="cell"><span class="pill ${o.role === 'initiated' ? 'cyan' : 'acid'}">${o.role}</span></span></div>`)
        .join('')}
    </div>
  </section>

  <section class="xs">
    ${head('x-journey', '03', 'journey', 'Leadership journey', 'Scope grew at every step: from research, to products, to teams, to platforms and a product portfolio.')}
    <ol class="journey">${jobs
      .map(
        (j, i) => `<li class="${i === 0 ? 'now' : ''}">
          <span class="mono j-year">${esc(j.year)}</span>
          <div>
            <h3>${esc(j.role)}</h3>
            <p class="j-org">${esc(j.org)}</p>
            <p class="mono j-scope">${esc(j.scope)}</p>
            <ul>${j.logs.filter((l) => !l.includes('▍')).slice(0, 3).map((l) => `<li>${esc(l.charAt(0).toUpperCase() + l.slice(1))}</li>`).join('')}</ul>
          </div>
        </li>`,
      )
      .join('')}</ol>
  </section>

  <section class="xs">
    ${head('x-cases', '04', 'case studies', 'AI solutions &amp; case studies', 'Problem, context, my contribution, approach, execution and outcome. Figures are measured, not estimated.')}
    <div class="cases">${caseStudies
      .map(
        (c) => `<article class="case">
          <div class="case-side">
            <h3>${esc(c.title)}</h3>
            <p class="case-out">${esc(c.outcome)}</p>
            <button class="linkish mono" type="button" data-explore="#card-${c.id}">model card →</button>
          </div>
          <dl>
            <dt>Problem</dt><dd>${esc(c.problem)}</dd>
            <dt>Context</dt><dd>${esc(c.context)}</dd>
            <dt>My contribution</dt><dd class="hl">${esc(c.contribution)}</dd>
            <dt>Approach</dt><dd>${esc(c.approach)}</dd>
            <dt>Execution</dt><dd>${esc(c.execution)}</dd>
          </dl>
        </article>`,
      )
      .join('')}</div>
  </section>

  <section class="xs np">
    ${head('x-innovation', '05', 'innovation', 'Innovation &amp; applied research', 'The hands-on side. Everything here runs in your browser.')}
    <div class="tiles">
      <button class="tile" type="button" data-explore="#lab"><b>The lab</b><span>Document extraction, an X-ray mirror on your camera, and data hidden in pixels.</span><i class="mono">open →</i></button>
      <button class="tile" type="button" data-explore="#models"><b>Model cards</b><span>${modelCards.length} systems with architecture, deployment and evaluation.</span><i class="mono">open →</i></button>
      <button class="tile" type="button" data-explore="#about"><b>How I design AI</b><span>My operating principles, and the layered architecture as a live diagram.</span><i class="mono">open →</i></button>
      <button class="tile" type="button" data-open-agent><b>Ask my agent</b><span>Hybrid BM25 + embedding search over this site, running locally.</span><i class="mono">⌘K</i></button>
    </div>
  </section>

  <section class="xs">
    ${head('x-research', '06', 'research', 'Research &amp; thought leadership')}
    <div class="research3">
      <div>
        <h4 class="mono">PhD &amp; publications</h4>
        <p>${esc(education[0].degree)}, ${esc(education[0].school)} (${education[0].year}). Reversible data hiding in images.</p>
        <ul class="plain">${publications.map((p) => `<li>${esc(p.title)} <i>${esc(p.venue)}</i></li>`).join('')}</ul>
        <p class="mono small"><a href="${L.scholar}" target="_blank" rel="noopener">Google Scholar ↗</a> · <a href="${L.orcid}" target="_blank" rel="noopener">ORCID ↗</a></p>
      </div>
      <div>
        <h4 class="mono">Recognition</h4>
        <ul class="plain">${recognition.map((r) => `<li><b>${esc(r.what)}</b> ${esc(r.where)} <span class="mono">${esc(r.when)}</span></li>`).join('')}</ul>
        <h4 class="mono">Writing</h4>
        <ul class="plain">${latest.map((a) => `<li><a href="${a.url}"${linkAttrs(a)}>${esc(a.title)}</a></li>`).join('')}</ul>
        <p class="mono small"><a href="${writingUrl}">all ${allWriting.length} articles →</a></p>
      </div>
      <div>
        <h4 class="mono">How I approach AI</h4>
        <ol class="plain num">${principles.map(([r]) => `<li>${esc(r)}</li>`).join('')}</ol>
        <p class="phil">${esc(philosophy)}</p>
      </div>
    </div>
  </section>

  <section class="xs xc">
    ${head('x-contact', '07', 'contact', "Let's talk", 'AI strategy, architecture, product development and transformation. I reply within a day.')}
    <div class="xc-links">
      <a class="btn primary" href="mailto:${profile.email}">${esc(profile.email)}</a>
      <a class="btn ghost" href="${L.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a>
      <a class="btn ghost" href="${L.scholar}" target="_blank" rel="noopener">Google Scholar ↗</a>
      <a class="btn ghost" href="${L.orcid}" target="_blank" rel="noopener">ORCID ↗</a>
      <a class="btn ghost" href="${L.github}" target="_blank" rel="noopener">GitHub ↗</a>
      <button class="btn ghost" type="button" id="exec-print">Download PDF</button>
    </div>
    <p class="mono small xc-foot">© ${new Date().getFullYear()} ${esc(profile.fullName)} · ${esc(profile.location)} · <button class="linkish mono" type="button" data-set-mode="explorer">switch to Explorer mode →</button></p>
  </section>`;
  $('#exec-print').addEventListener('click', () => window.print());
}
