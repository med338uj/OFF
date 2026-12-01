// Small HTTP helpers shared by the account API: JSON answers, body reading, cookies, same-origin check.
// Written against plain Node request/response objects, so the same handlers run on Vercel and on tools/serve.mjs.

export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export const send = (res, status, body, headers = {}) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  res.end(JSON.stringify(body));
};

export const readJson = async req => {
  // On Vercel `req.body` is already parsed (and reading it throws when the JSON is malformed).
  let ready;
  try { ready = req.body; } catch { throw new ApiError(400, 'bad_json', 'Requête illisible.'); }
  if (ready !== undefined && ready !== null) {
    if (typeof ready === 'string' || Buffer.isBuffer(ready)) {
      try { ready = JSON.parse(ready.toString('utf8') || '{}'); } catch { throw new ApiError(400, 'bad_json', 'Requête illisible.'); }
    }
    if (typeof ready !== 'object' || Array.isArray(ready)) throw new ApiError(400, 'bad_json', 'Requête illisible.');
    return ready;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 20_000) throw new ApiError(413, 'too_large', 'Requête trop volumineuse.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { throw new ApiError(400, 'bad_json', 'Requête illisible.'); }
};

export const readCookies = req => {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const at = part.indexOf('=');
    if (at < 0) continue;
    try { out[part.slice(0, at).trim()] = decodeURIComponent(part.slice(at + 1).trim()); } catch { /* malformed cookie: ignored */ }
  }
  return out;
};

const isLocalHost = host => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);

export const isSecure = req => !isLocalHost(String(req.headers.host || ''));

/** Requests that change something must come from our own pages: same host in Origin (or Referer). */
export const assertSameOrigin = req => {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  const source = req.headers.origin || req.headers.referer;
  if (!source) throw new ApiError(403, 'forbidden', 'Requête refusée.');
  let sourceHost = '';
  try { sourceHost = new URL(source).host; } catch { /* stays empty */ }
  if (!sourceHost || sourceHost !== host) throw new ApiError(403, 'forbidden', 'Requête refusée.');
};

/** Wraps a handler: method check, same-origin check for writes, and one place where errors become JSON. */
export const route = (method, handler) => async (req, res) => {
  try {
    if (req.method !== method) { res.setHeader('Allow', method); throw new ApiError(405, 'method', 'Méthode non autorisée.'); }
    if (method !== 'GET') assertSameOrigin(req);
    await handler(req, res);
  } catch (error) {
    if (error instanceof ApiError) { send(res, error.status, { error: error.code, message: error.message }); return; }
    console.error('[api]', error);
    send(res, 500, { error: 'server', message: 'Le service de comptes ne répond pas pour le moment : réessayez dans un instant.' });
  }
};
