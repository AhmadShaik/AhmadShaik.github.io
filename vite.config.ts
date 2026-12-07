import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { sitePages } from './scripts/site-pages';

const mp = JSON.parse(
  readFileSync(new URL('./node_modules/@mediapipe/tasks-vision/package.json', import.meta.url), 'utf8'),
);

export default defineConfig({
  // Root deploy (user site or custom domain). For a project repo, set BASE=/repo-name/
  base: process.env.BASE ?? '/',
  define: { __MP_VERSION__: JSON.stringify(mp.version) },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  plugins: [sitePages()],
});
