// Quick sanity check of every page after an edit:  node tools/check-pages.mjs
// Each inline script must parse, <style> tags must balance (a stray one once swallowed the sign-in styles),
// every local image / icon a page points to must exist, and the Google button must appear once per page.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const pages = ['index.html', '404.html', 'atlas/index.html', 'la-mer/index.html', 'sahara/index.html', 'onmaps/index.html', 'carte-cadeau/index.html'];
let problems = 0;
const fail = (page, message) => { problems++; console.error(`FAIL ${page}: ${message}`); };

for (const page of pages) {
  const html = readFileSync(join(site, page), 'utf8');
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
  for (const [, code] of scripts) { try { new Function(code); } catch (error) { fail(page, `script does not parse: ${error.message}`); } }
  const opened = (html.match(/<style[\s>]/g) || []).length, closed = (html.match(/<\/style>/g) || []).length;
  if (opened !== closed) fail(page, `${opened} <style> for ${closed} </style>`);
  const google = (html.match(/Continuer avec Google<\/button>/g) || []).length;
  if (google !== 1) fail(page, `${google} Google buttons (expected 1)`);
  const refs = new Set();
  for (const [, url] of html.matchAll(/\b(?:src|href)="([^"#?]+\.(?:webp|avif|jpg|png|svg|ico|woff2|webmanifest))"/g)) refs.add(url);
  for (const [, list] of html.matchAll(/\b(?:srcset|imagesrcset)="([^"]+)"/g)) for (const entry of list.split(',')) refs.add(entry.trim().split(/\s+/)[0]);
  for (const [, url] of html.matchAll(/url\(([^)]+\.woff2)\)/g)) refs.add(url);
  for (const url of refs) {
    if (/^https?:/.test(url)) continue;
    const file = url.startsWith('/') ? join(site, url) : join(site, dirname(page), url);
    if (!existsSync(file)) fail(page, `missing file ${url}`);
  }
  console.log(`ok   ${page}: ${scripts.length} scripts, ${opened} styles, ${refs.size} local files`);
}
if (problems) { console.error(`${problems} problem(s)`); process.exit(1); }
console.log('all pages pass');
