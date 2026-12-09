// Local preview server:  node tools/serve.mjs  →  http://localhost:4173   (another port: node tools/serve.mjs 4180)
// Serves the site folder as a static host would: folder URLs open their index.html, unknown addresses get 404.html.
// It also runs the account API of /api the way Vercel does, on an embedded Postgres kept in .data/
// (devDependency @electric-sql/pglite — `npm install` once). With DATABASE_URL set, it uses that database instead.

import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || Number(process.argv[2]) || 4173;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};
const hidden = /^(tools|content|api|dist|node_modules|\.[^/]*)(\/|$)|\.md$|^package(-lock)?\.json$|^vercel\.json$/i;

// ---- account API (same files as on Vercel) ---------------------------------------------------
let accounts = 'off (run `npm install` to try accounts locally)';
if (process.env.DATABASE_URL || process.env.POSTGRES_URL) {
  accounts = 'on (DATABASE_URL)';
} else if (process.env.OFFMAPS_NO_DB !== '1') {
  try {
    const { PGlite } = await import('@electric-sql/pglite');
    const folder = process.env.OFFMAPS_DEV_DB_DIR || join(site, '.data', 'pglite');
    mkdirSync(folder, { recursive: true });
    const database = new PGlite(folder);
    await database.waitReady;
    globalThis.__OFFMAPS_DEV_DB__ = database;
    accounts = 'on (embedded Postgres in .data/)';
  } catch (error) {
    // package not installed, or the folder cannot be opened: the site falls back to device-local accounts
    if (error?.code !== 'ERR_MODULE_NOT_FOUND') accounts = `off (${error?.message ?? error})`;
  }
}

// ---- e-mail: without GMAIL_USER / GMAIL_APP_PASSWORD nothing is sent, messages land in .data/outbox ------
let mail = 'Gmail (GMAIL_USER)';
if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
  globalThis.__OFFMAPS_DEV_OUTBOX__ = join(site, '.data', 'outbox');
  mail = 'not sent — written to .data/outbox';
}

const api = async (request, response, url) => {
  const name = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '');
  if (!/^[a-z]+(\/[a-z]+)?$/.test(name)) return false;
  const file = join(site, 'api', `${name}.js`);
  try { await stat(file); } catch { return false; }
  const { default: handler } = await import(pathToFileURL(file).href);
  await handler(request, response);
  return true;
};

const find = async pathname => {
  const clean = normalize(decodeURIComponent(pathname)).split(sep).join('/').replace(/^\/+/, '');
  if (clean.includes('..') || hidden.test(clean)) return null;
  let file = join(site, clean);
  try {
    const info = await stat(file);
    if (info.isDirectory()) {
      if (!pathname.endsWith('/')) return { redirect: pathname + '/' };
      file = join(file, 'index.html');
      await stat(file);
    }
    return { file };
  } catch { return null; }
};

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    try {
      if (await api(request, response, url)) return;
    } catch (error) {
      console.error(error);
      if (!response.headersSent) { response.writeHead(500, { 'Content-Type': 'application/json' }); response.end('{"error":"server"}'); }
      return;
    }
    response.writeHead(404, { 'Content-Type': 'application/json' });
    response.end('{"error":"not_found"}');
    return;
  }
  const hit = await find(url.pathname);
  if (hit?.redirect) { response.writeHead(301, { Location: hit.redirect + url.search }); response.end(); return; }
  const file = hit?.file ?? join(site, '404.html');
  try {
    const body = await readFile(file);
    response.writeHead(hit ? 200 : 404, { 'Content-Type': types[extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('404');
  }
}).listen(port, () => console.log(`OFFmaps preview: http://localhost:${port}  ·  accounts: ${accounts}  ·  mail: ${mail}`));
