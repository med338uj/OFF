// Copies the finished site into dist/ for hosts that expect a build step (Vercel: `npm run build` -> dist).
// Static files are copied as-is; the only transforms are the small index.html patches below. No dependencies.
// The account API lives in /api (Vercel serverless functions) and is deployed by Vercel itself, not copied here.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(site, 'dist');
const publish = [
  'index.html', '404.html', 'atlas', 'la-mer', 'sahara', 'onmaps', 'images', 'fonts',
  'favicon.ico', 'favicon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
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

// --- index.html patches (kept here so the heavy HTML page never needs manual re-uploads) ---
const page = join(dist, 'index.html');
if (existsSync(page)) {
  let html = readFileSync(page, 'utf8');
  const patches = [
    // Mohamed Bakkouri's photo is the largest of the team row
    ['#studio .st__person:nth-child(2) { --h: 58; }', '#studio .st__person:nth-child(2) { --h: 74; }'],
    // nav logo intrinsic size now matches logo.svg (390x205)
    ['alt="OFFmaps" width="390" height="201"', 'alt="OFFmaps" width="390" height="205"'],
  ];
  for (const [from, to] of patches) {
    if (html.includes(from)) html = html.replace(from, to);
  }
  writeFileSync(page, html);
}

console.log(`dist/ ready: ${copied.join(', ')}`);
if (missing.length) console.warn(`dist/ WARNING, not found and skipped: ${missing.join(', ')}`);
