#!/usr/bin/env node
/**
 * Prepare photos for the site. Strips ALL hidden metadata (GPS location, camera, date, owner),
 * fixes rotation, resizes, and saves fast-loading WebP files.
 *
 *   npm run photos                                  every image in photos-to-review/  → gallery
 *   npm run photos -- path/to/a.jpg b.png           specific files                    → gallery
 *   npm run photos -- --group "Talks & events" ...  set the gallery group for new entries
 *   npm run photos -- --writing my-diagram.png      for an article                    → public/writing/
 *
 * New gallery photos are added to content/gallery/photos.json with "published": false.
 * Fill in alt/caption/place/year/group, then set "published": true.
 */
import { readdirSync, existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, basename, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const INBOX = join(ROOT, 'photos-to-review');
const IMG = /\.(jpe?g|png|webp|avif|tiff?)$/i;

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const writing = args.includes('--writing');
if (writing) args.splice(args.indexOf('--writing'), 1);
const group = flag('--group') ?? 'Moments';

let files = args.length ? args : existsSync(INBOX) ? readdirSync(INBOX).map((f) => join(INBOX, f)) : [];
files = files.flatMap((f) => (statSync(f).isDirectory() ? readdirSync(f).map((x) => join(f, x)) : [f])).filter((f) => IMG.test(f));
if (!files.length) {
  console.log(`No images found. Put photos in ${relative(ROOT, INBOX)}/ or pass file paths.`);
  process.exit(0);
}

const slug = (f) => basename(f, extname(f)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'photo';
const out = join(ROOT, writing ? 'public/writing' : 'public/gallery');
mkdirSync(join(out, 'thumbs'), { recursive: true });
if (writing) mkdirSync(out, { recursive: true });

const jsonPath = join(ROOT, 'content/gallery/photos.json');
const entries = existsSync(jsonPath) ? JSON.parse(readFileSync(jsonPath, 'utf8')) : [];

for (const f of files) {
  const name = slug(f);
  // .rotate() applies the camera's orientation; sharp drops every metadata block unless asked to keep it.
  const full = sharp(f).rotate().resize({ width: writing ? 1600 : 2000, height: 2000, fit: 'inside', withoutEnlargement: true });
  const info = await full.webp({ quality: 80 }).toFile(join(out, `${name}.webp`));
  if (writing) {
    console.log(`✓ public/writing/${name}.webp  →  in your article:  ![describe the image](/writing/${name}.webp)`);
    continue;
  }
  const thumb = await sharp(f).rotate().resize({ width: 720, withoutEnlargement: true }).webp({ quality: 72 }).toFile(join(out, 'thumbs', `${name}.webp`));
  const existing = entries.find((e) => e.file === name);
  if (existing) Object.assign(existing, { w: thumb.width, h: thumb.height });
  else entries.push({ file: name, w: thumb.width, h: thumb.height, alt: '', caption: '', place: '', year: '', group, published: false });
  console.log(`✓ public/gallery/${name}.webp  ${info.width}×${info.height}  ${(info.size / 1024).toFixed(0)} KB${existing ? '  (updated)' : '  (new, unpublished)'}`);
}
if (!writing) {
  mkdirSync(join(ROOT, 'content/gallery'), { recursive: true });
  writeFileSync(jsonPath, JSON.stringify(entries, null, 2) + '\n');
  console.log(`\nEdit content/gallery/photos.json: add a caption, place, year and group, then set "published": true.`);
}
