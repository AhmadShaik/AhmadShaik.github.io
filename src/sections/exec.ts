// The Executive page as one HTML string. scripts/site-pages.ts writes it into index.html at build time,
// so it is readable without JavaScript. Keep this file free of DOM and import.meta access.
import {
  profile, headline, modelCards, publications, recognition, education, checkpoints,
  principles, philosophy, pillars, outcomes, caseStudies,
} from '../content';
import { esc, fmt } from '../util';
import { linkAttrs, type WritingItem } from '../writing-item';

export function execHtml({ base, writing }: { base: string; writing: WritingItem[] }): string {
  const writingUrl = `${base}writing/`;
  const L = profile.links;
  const kpi = (h: (typeof headline)[number]) => `${h.prefix ?? ''}${fmt(h.value, h.decimals ?? 0)}${h.suffix ?? ''}`;
  const head = (id: string, idx: string, kicker: string, title: string, sub = '') => `
    <header class="xs-head" id="${id}">
      <span class="mono xs-k">${idx} · ${kicker}</span>
      <h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}
    </header>`;
  const jobs = checkpoints.filter((c) => !c.role.startsWith('BTech')).reverse();
  const latest = writing.slice(0, 3);

  return `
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
      <source srcset="${base}images/portrait.webp" type="image/webp" />
      <img src="${base}images/portrait.jpg" width="640" height="800" alt="Portrait of ${esc(profile.fullName)}" fetchpriority="high" decoding="async" />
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
        <p class="mono small"><a href="${writingUrl}">all ${writing.length} articles →</a></p>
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
}
