# ahmad.shaik — portfolio

An interactive portfolio for a Principal Data Scientist, styled as a live ML pipeline.

| Section | What it is |
|---|---|
| Boot | Terminal "model loading" intro (once per session, skippable) |
| Hero | Three.js latent space: ~15k particles morph into the name; cursor = query vector with nearest-neighbour skill labels |
| 01 Run | Career drawn as a training loss curve; scroll to train, checkpoints = roles |
| 02 Models | Projects as model cards with animated eval metrics + skills "feature store" |
| 03 Lab | **Extraction** replay (synthetic docs) · **X-ray mirror**: face + hand tracking pinned to 3D anatomy (`public/lab/xray.html`, loads only when its tab opens, preview needs no camera) · **Steganography** — real reversible histogram-shifting embed/extract |
| 04 Research | Publications, awards, education, Scholar/ORCID |
| 05 Contact | `POST /hire-ahmad` |
| ⌘K / `/` | Agent console: commands + hybrid BM25 + MiniLM (transformers.js) retrieval over the site content |
| Executive mode | Fast, clean, printable one-pager (Download PDF = print to PDF) |

## Edit content
Everything lives in **`src/content.ts`**. Rule: no employer or client names; numbers are fine.

## Develop
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # → dist/
```

## Deploy (GitHub Pages)
1. Create a repo named **`AhmadShaik.github.io`** and push `main`.
2. Repo → Settings → Pages → Source: **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` builds and deploys on every push.
3. Using a project repo instead (e.g. `/portfolio/`)? Change the build step to `BASE=/portfolio/ npm run build`.

## Custom domain (later)
1. Add `public/CNAME` containing your domain, e.g. `ahmadshaik.ai`.
2. DNS: apex → `A` records 185.199.108.153 / .109.153 / .110.153 / .111.153; `www` → `CNAME AhmadShaik.github.io`.
3. Settings → Pages → Custom domain → enable **Enforce HTTPS**.
