// Copies the finished site into dist/ for hosts that expect a build step (Vercel: `npm run build` -> dist).
// Nothing is transformed: the site is plain static files. No dependencies.  Run:  npm run build
// The account API lives in /api (Vercel serverless functions) and is deployed by Vercel itself, not copied here.

import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(site, 'dist');
const publish = [
  'index.html', '404.html', 'atlas', 'la-mer', 'sahara', 'onmaps', 'images', 'fonts',
  'favicon.svg', 'favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'site.webmanifest', 'og-image.png', 'LICENSE', 'CREDITS.md',
];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
const copied = [], missing = [];
for (const entry of publish) {
  // a file missing from the repository must not break the deployment: it is reported and skipped
  if (!existsSync(join(site, entry))) { missing.push(entry); continue; }
  cpSync(join(site, entry), join(dist, entry), { recursive: true });
  copied.push(entry);
}
console.log(`dist/ ready: ${copied.join(', ')}`);
if (missing.length) console.warn(`dist/ WARNING, not found and skipped: ${missing.join(', ')}`);
