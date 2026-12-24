/**
 * Builds the Writing and Gallery pages as plain static HTML.
 *
 *   content/writing/*.md        one file per article (front matter + Markdown)
 *   content/gallery/photos.json gallery entries (made by `npm run photos`)
 *   public/gallery, public/writing  processed, metadata-free images
 *
 * Drafts and unpublished photos show up in `npm run dev` and when DRAFTS=1, never in a normal build.
 * The main app reads a summary through the `virtual:site-index` module, and the Executive page is written into index.html.
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { marked } from 'marked';
import sharp from 'sharp';
import { articles, education, expertise, interests, profile, recognition } from '../src/content';
import { execHtml } from '../src/sections/exec';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
const SITE = 'https://shaikahmad.com';
const VIRTUAL = 'virtual:site-index';

// ---------------------------------------------------------------- content
export interface Post {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  draft: boolean;
  cover?: string;
  minutes: number;
  html: string;
  toc: { id: string; text: string }[];
}

export interface Photo {
  file: string; // name without extension, in public/gallery
  w: number;
  h: number;
  alt: string;
  caption: string;
  place: string;
  year: string;
  group: string;
  published: boolean;
}

function frontMatter(src: string, file: string): { meta: Record<string, string>; body: string } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing the --- front matter block at the top`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i < 0) throw new Error(`${file}: front matter line needs "key: value" → ${line}`);
    meta[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
  return { meta, body: m[2] };
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function loadPosts(includeDrafts: boolean): Post[] {
  const dir = join(ROOT, 'content/writing');
  if (!existsSync(dir)) return [];
  const posts = readdirSync(dir)
    .filter((f) => f.endsWith('.md') && (includeDrafts || !f.startsWith('_')))
    .map((f): Post => {
      const { meta, body } = frontMatter(readFileSync(join(dir, f), 'utf8'), f);
      for (const k of ['title', 'date', 'summary']) if (!meta[k]) throw new Error(`content/writing/${f}: "${k}:" is required`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`content/writing/${f}: date must look like 2026-12-07`);
      const toc: Post['toc'] = [];
      const html = (marked.parse(body, { async: false }) as string).replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner: string) => {
        let id = slugify(inner) || 'section';
        while (toc.some((t) => t.id === id)) id += '-2';
        toc.push({ id, text: inner.replace(/<[^>]+>/g, '') });
        return `<h2 id="${id}">${inner}</h2>`;
      });
      const words = body.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
      return {
        slug: basename(f, '.md').replace(/^_/, '').replace(/^\d{4}-\d{2}-\d{2}-/, ''),
        title: meta.title,
        date: meta.date,
        summary: meta.summary,
        tags: (meta.tags ?? '').replace(/^\[|\]$/g, '').split(',').map((t) => t.trim()).filter(Boolean),
        draft: f.startsWith('_') || /^(true|yes)$/i.test(meta.draft ?? ''),
        cover: meta.cover || undefined,
        minutes: Math.max(1, Math.round(words / 220)),
        html,
        toc,
      };
    })
    .filter((p) => includeDrafts || !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
  const seen = new Set<string>();
  for (const p of posts) {
    if (seen.has(p.slug)) throw new Error(`Two articles share the address /writing/${p.slug}/. Rename one file.`);
    seen.add(p.slug);
  }
  return posts;
}

export function loadPhotos(includeUnpublished: boolean): Photo[] {
  const f = join(ROOT, 'content/gallery/photos.json');
  if (!existsSync(f)) return [];
  const all = JSON.parse(readFileSync(f, 'utf8')) as Photo[];
  for (const p of all) {
    if (!existsSync(join(ROOT, 'public/gallery', `${p.file}.webp`))) throw new Error(`photos.json: public/gallery/${p.file}.webp is missing`);
  }
  return all.filter((p) => includeUnpublished || p.published);
}

/** Fails the build if any image that will be published still carries EXIF/XMP/IPTC data (GPS, camera, owner). */
async function assertNoImageMetadata() {
  const bad: string[] = [];
  const walk = async (dir: string) => {
    if (!existsSync(dir)) return;
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { await walk(p); continue; }
      if (!/\.(jpe?g|png|webp|avif|tiff?|heic)$/i.test(name)) continue;
      const m = await sharp(p).metadata();
      if (m.exif || m.xmp || m.iptc) bad.push(p.slice(ROOT.length + 1));
    }
  };
  await walk(join(ROOT, 'public'));
  if (bad.length) {
    throw new Error(
      `These images still contain hidden metadata (possibly GPS location):\n  ${bad.join('\n  ')}\n` +
        'Process them with `npm run photos` instead of copying them in directly.',
    );
  }
}

// ---------------------------------------------------------------- html helpers
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const abs = (base: string, path: string) => SITE + base + path.replace(/^\//, '');

/** Search engines join these profiles to one person through the shared @id. */
const PERSON_ID = SITE + '/#person';
const jsonLd = (data: object) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const personLd = () => jsonLd({
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  url: SITE + '/',
  mainEntity: {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: profile.name,
    honorificPrefix: profile.honorific,
    alternateName: profile.fullName,
    url: SITE + '/',
    image: SITE + '/images/portrait.jpg',
    jobTitle: profile.title,
    description: profile.valueProp,
    homeLocation: { '@type': 'Place', name: profile.location },
    alumniOf: [...new Set(education.map((e) => e.school))].map((name) => ({ '@type': 'CollegeOrUniversity', name })),
    award: recognition.filter((r) => r.what.includes('Award')).map((r) => `${r.what}, ${r.where}, ${r.when}`),
    knowsAbout: [...new Set([...interests, ...expertise['Generative AI'], 'Computer vision'])],
    sameAs: Object.values(profile.links),
  },
});

/** Fills the placeholders in index.html so the main page is complete without JavaScript. */
function fillHome(html: string, base: string, posts: Post[], hasGallery: boolean) {
  const writing = [
    ...posts.map((p) => ({ title: p.title, url: `${base}writing/${p.slug}/`, date: p.date, minutes: p.minutes, summary: p.summary, tags: p.tags, own: true })),
    ...articles.map((a) => ({ ...a, own: false })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const parts: Record<string, string> = {
    '<!--exec-->': execHtml({ base, writing }),
    '<!--nav-gallery-->': hasGallery ? `<a href="${base}gallery/">gallery</a>` : '',
    '<!--person-ld-->': personLd(),
  };
  for (const [mark, value] of Object.entries(parts)) {
    if (!html.includes(mark)) throw new Error(`index.html: the ${mark} placeholder is missing`);
    html = html.replace(mark, () => value);
  }
  return html;
}

interface Ctx { base: string; css: string; galleryJs: string; hasGallery: boolean; preview: boolean }

function layout(c: Ctx, o: { title: string; description: string; path: string; active: string; body: string; image?: string; type?: string; scripts?: string; head?: string }) {
  const b = c.base;
  const url = abs(b, o.path);
  const img = o.image ? (o.image.startsWith('http') ? o.image : abs(b, o.image)) : abs(b, 'images/og.jpg');
  const nav = [
    ['home', '', 'home'],
    ['writing', 'writing/', 'writing'],
    ...(c.hasGallery ? [['gallery', 'gallery/', 'gallery']] : []),
    ['contact', '#x-contact', 'contact'],
  ]
    .map(([k, href, label]) => `<a href="${b}${href}"${k === o.active ? ' aria-current="page"' : ''}>${label}</a>`)
    .join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}" />
<link rel="canonical" href="${url}" />
<meta property="og:title" content="${esc(o.title)}" />
<meta property="og:description" content="${esc(o.description)}" />
<meta property="og:type" content="${o.type ?? 'website'}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${img}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${img}" />
<meta name="theme-color" content="#080d18" />
<link rel="icon" href="${b}favicon.ico" sizes="32x32" />
<link rel="icon" href="${b}favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="${b}apple-touch-icon.png" />
<link rel="alternate" type="application/rss+xml" title="${esc(profile.fullName)} — Writing" href="${b}writing/feed.xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300..700&family=Geist+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="${c.css}" />
${o.head ?? ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="pg-top">
  <a class="brand" href="${b}" aria-label="Home"><span class="brand-mark">s<span>/</span>a</span><span class="brand-name">dr.shaik.ahmad</span></a>
  <nav class="pg-nav" aria-label="Site">${nav}</nav>
</header>
${c.preview ? '<p class="preview-bar mono">preview build · drafts and unpublished photos are visible</p>' : ''}
<main id="main">
${o.body}
</main>
<footer class="pg-foot mono">
  <span>© ${new Date().getFullYear()} ${esc(profile.fullName)}</span>
  <span><a href="${b}writing/feed.xml">rss</a> · <a href="${profile.links.linkedin}" rel="noopener">linkedin ↗</a> · <a href="${b}">home</a></span>
</footer>
${o.scripts ?? ''}
</body>
</html>
`;
}

const tagsHtml = (tags: string[]) => (tags.length ? `<span class="tags">${tags.map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</span>` : '');

interface ListItem { title: string; href: string; date: string; minutes: number; summary: string; tags: string[]; own: boolean; draft?: boolean }

function writingIndex(c: Ctx, posts: Post[]) {
  const items: ListItem[] = [
    ...posts.map((p) => ({ title: p.title, href: `${c.base}writing/${p.slug}/`, date: p.date, minutes: p.minutes, summary: p.summary, tags: p.tags, own: true, draft: p.draft })),
    ...articles.map((a) => ({ title: a.title, href: a.url, date: a.date, minutes: a.minutes, summary: a.summary, tags: a.tags, own: false })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  // Filter chips: topics used more than once, plus any topic from an article written here.
  const count = new Map<string, number>();
  items.forEach((i) => i.tags.forEach((t) => count.set(t, (count.get(t) ?? 0) + (i.own ? 2 : 1))));
  const allTags = [...count].filter(([, n]) => n > 1).map(([t]) => t).sort();
  const rows = items
    .map(
      (i) => `<li class="w-row" data-tags="${esc(i.tags.join('|'))}">
  <a href="${i.href}"${i.own ? '' : ' rel="noopener" target="_blank"'}>
    <span class="w-meta mono">${fmtDate(i.date)} · ${i.minutes} min${i.own ? '' : ' · <span class="w-src">medium ↗</span>'}${i.draft ? ' · <span class="w-draft">draft</span>' : ''}</span>
    <span class="w-title">${esc(i.title)}</span>
    <span class="w-sum">${esc(i.summary)}</span>
  </a>
</li>`,
    )
    .join('\n');
  const body = `<section class="pg-head">
  <p class="mono kicker">writing</p>
  <h1>Notes on applied AI</h1>
  <p class="lede">Enterprise AI, GenAI, industrial computer vision and leading data science teams. Articles written here, plus earlier pieces on Medium.</p>
</section>
<section class="pg-body">
  ${allTags.length > 1 ? `<div class="w-filter mono" role="group" aria-label="Filter by topic"><button type="button" aria-pressed="true" data-tag="">all</button>${allTags.map((t) => `<button type="button" aria-pressed="false" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
  <ol class="w-list">${rows}</ol>
</section>`;
  const filter = `<script>
document.querySelector('.w-filter')?.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const tag = b.dataset.tag;
  document.querySelectorAll('.w-filter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('.w-row').forEach((r) => { r.hidden = !!tag && !r.dataset.tags.split('|').includes(tag); });
});
</script>`;
  return layout(c, {
    title: `Writing — ${profile.fullName}`,
    description: 'Articles on enterprise AI, GenAI, industrial computer vision and leading data science teams.',
    path: 'writing/',
    active: 'writing',
    body,
    scripts: filter,
  });
}

function postPage(c: Ctx, p: Post, prev?: Post, next?: Post) {
  const b = c.base;
  const toc = p.toc.length >= 3
    ? `<nav class="toc" aria-label="On this page"><p class="mono">on this page</p><ol>${p.toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol></nav>`
    : '';
  const cover = p.cover ? `<figure class="post-cover"><img src="${p.cover.startsWith('/') ? b + p.cover.slice(1) : p.cover}" alt="" /></figure>` : '';
  const nav = prev || next
    ? `<nav class="post-nav" aria-label="More writing">
  ${next ? `<a href="${b}writing/${next.slug}/"><span class="mono">← newer</span>${esc(next.title)}</a>` : '<span></span>'}
  ${prev ? `<a class="r" href="${b}writing/${prev.slug}/"><span class="mono">older →</span>${esc(prev.title)}</a>` : '<span></span>'}
</nav>`
    : '';
  const ld = jsonLd({
    '@context': 'https://schema.org', '@type': 'Article', headline: p.title, datePublished: p.date, description: p.summary,
    author: { '@type': 'Person', '@id': PERSON_ID, name: profile.fullName, url: SITE + '/' },
  });
  const body = `<article class="post${p.toc.length >= 3 ? ' has-toc' : ''}">
  <header class="post-head">
    <a class="back mono" href="${b}writing/">← all writing</a>
    <p class="mono post-meta">${fmtDate(p.date)} · ${p.minutes} min read${p.draft ? ' · <span class="w-draft">draft</span>' : ''}</p>
    <h1>${esc(p.title)}</h1>
    <p class="post-sum">${esc(p.summary)}</p>
    ${tagsHtml(p.tags)}
  </header>
  ${cover}
  <div class="post-grid">
    ${toc}
    <div class="prose">${p.html}</div>
  </div>
  <footer class="post-foot">
    <div class="author">
      <img src="${b}images/portrait.webp" alt="" width="64" height="64" loading="lazy" />
      <div><b>${esc(profile.fullName)}</b><span>${esc(profile.positioning)}. ${esc(profile.title)}.</span>
      <span class="mono"><a href="${b}">about me</a> · <a href="${profile.links.linkedin}" rel="noopener">linkedin ↗</a> · <a href="${b}writing/feed.xml">rss</a></span></div>
    </div>
    ${nav}
  </footer>
</article>`;
  return layout(c, {
    title: `${p.title} — ${profile.fullName}`,
    description: p.summary,
    path: `writing/${p.slug}/`,
    active: 'writing',
    body,
    image: p.cover,
    type: 'article',
    head: `<meta property="article:published_time" content="${p.date}" />\n${ld}`,
  });
}

function galleryPage(c: Ctx, photos: Photo[]) {
  const b = c.base;
  const groups = [...new Set(photos.map((p) => p.group || 'Moments'))];
  let n = 0;
  const sections = groups
    .map((g) => {
      const items = photos
        .filter((p) => (p.group || 'Moments') === g)
        .map((p) => {
          const cap = [p.caption, [p.place, p.year].filter(Boolean).join(', ')].filter(Boolean).join(' — ');
          return `<figure class="g-item">
  <button type="button" data-i="${n++}" data-full="${b}gallery/${p.file}.webp" data-cap="${esc(cap)}" data-alt="${esc(p.alt || p.caption)}" aria-label="Open photo: ${esc(p.alt || p.caption || 'photo')}">
    <img src="${b}gallery/thumbs/${p.file}.webp" width="${p.w}" height="${p.h}" alt="${esc(p.alt || p.caption)}" loading="lazy" decoding="async" />
  </button>
  ${cap ? `<figcaption>${esc(cap)}${p.published ? '' : ' <span class="w-draft mono">unpublished</span>'}</figcaption>` : p.published ? '' : '<figcaption><span class="w-draft mono">unpublished · no caption</span></figcaption>'}
</figure>`;
        })
        .join('\n');
      return `<section class="g-group">${groups.length > 1 ? `<h2 class="mono">${esc(g)}</h2>` : ''}<div class="g-grid">${items}</div></section>`;
    })
    .join('\n');
  const body = `<section class="pg-head">
  <p class="mono kicker">gallery</p>
  <h1>Moments</h1>
  <p class="lede">Talks, shop floors, teams and events from the work behind this site.</p>
</section>
<section class="pg-body">
${photos.length ? sections : '<p class="empty mono">Photos coming soon.</p>'}
</section>
<dialog class="lb" aria-label="Photo viewer">
  <button class="lb-x" type="button" aria-label="Close">×</button>
  <button class="lb-prev" type="button" aria-label="Previous photo">‹</button>
  <figure><img alt="" /><figcaption></figcaption></figure>
  <button class="lb-next" type="button" aria-label="Next photo">›</button>
</dialog>`;
  return layout(c, {
    title: `Gallery — ${profile.fullName}`,
    description: 'Photos from talks, shop floors, teams and events.',
    path: 'gallery/',
    active: 'gallery',
    body,
    scripts: `<script src="${c.galleryJs}" defer></script>`,
  });
}

function feed(base: string, posts: Post[]) {
  const items = posts
    .map((p) => `<item><title>${esc(p.title)}</title><link>${abs(base, `writing/${p.slug}/`)}</link><guid>${abs(base, `writing/${p.slug}/`)}</guid><pubDate>${new Date(p.date + 'T00:00:00Z').toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(profile.fullName)} — Writing</title>
<link>${abs(base, 'writing/')}</link>
<description>Notes on applied AI.</description>
<language>en</language>
${items}
</channel></rss>
`;
}

function sitemap(base: string, posts: Post[], hasGallery: boolean) {
  const paths = ['', 'writing/', ...posts.map((p) => `writing/${p.slug}/`), ...(hasGallery ? ['gallery/'] : [])];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${abs(base, p)}</loc></url>`).join('\n')}
</urlset>
`;
}

// ---------------------------------------------------------------- plugin
export function sitePages(): Plugin {
  let base = '/';
  let preview = false;
  const read = (f: string) => readFileSync(join(ROOT, 'src/pages', f), 'utf8');

  const render = (c: Ctx, posts: Post[], photos: Photo[]) => {
    const files: Record<string, string> = {
      'writing/index.html': writingIndex(c, posts),
      'writing/feed.xml': feed(base, posts.filter((p) => !p.draft)),
      'gallery/index.html': galleryPage(c, photos),
      'sitemap.xml': sitemap(base, posts.filter((p) => !p.draft), photos.some((p) => p.published)),
    };
    posts.forEach((p, i) => (files[`writing/${p.slug}/index.html`] = postPage(c, p, posts[i + 1], posts[i - 1])));
    return files;
  };

  return {
    name: 'site-pages',
    configResolved(cfg) {
      base = cfg.base;
      preview = cfg.command === 'serve' || process.env.DRAFTS === '1';
    },
    transformIndexHtml: { order: 'pre', handler: (html) => fillHome(html, base, loadPosts(preview), loadPhotos(preview).length > 0) },
    resolveId: (id) => (id === VIRTUAL ? '\0' + VIRTUAL : undefined),
    load(id) {
      if (id !== '\0' + VIRTUAL) return;
      const posts = loadPosts(preview).map(({ slug, title, date, summary, tags, minutes, draft }) => ({ slug, title, date, summary, tags, minutes, draft }));
      return `export default ${JSON.stringify({ posts })};`;
    },
    async buildStart() {
      if (preview) return;
      await assertNoImageMetadata();
      for (const f of ['content/writing', 'content/gallery']) this.addWatchFile(join(ROOT, f));
    },
    generateBundle() {
      const css = this.getFileName(this.emitFile({ type: 'asset', name: 'pages.css', source: read('pages.css') }));
      const js = this.getFileName(this.emitFile({ type: 'asset', name: 'gallery.js', source: read('gallery.js') }));
      const photos = loadPhotos(preview);
      const c: Ctx = { base, css: base + css, galleryJs: base + js, hasGallery: photos.length > 0, preview };
      for (const [fileName, source] of Object.entries(render(c, loadPosts(preview), photos))) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        const path = url.startsWith(base) ? url.slice(base.length) : url.replace(/^\//, '');
        if (path === '__pages/pages.css' || path === '__pages/gallery.js') {
          res.setHeader('Content-Type', path.endsWith('.css') ? 'text/css' : 'text/javascript');
          return res.end(read(basename(path)));
        }
        const key = path === 'writing' || path === 'gallery' ? `${path}/index.html` : path.endsWith('/') ? `${path}index.html` : path;
        if (!/^(writing|gallery)\//.test(key) && key !== 'sitemap.xml') return next();
        try {
          const photos = loadPhotos(true);
          const c: Ctx = { base, css: `${base}__pages/pages.css`, galleryJs: `${base}__pages/gallery.js`, hasGallery: photos.length > 0, preview: true };
          const page = render(c, loadPosts(true), photos)[key];
          if (!page) return next();
          res.setHeader('Content-Type', extname(key) === '.xml' ? 'application/xml' : 'text/html');
          res.end(page);
        } catch (e) {
          res.statusCode = 500;
          res.end(String(e));
        }
      });
    },
  };
}
