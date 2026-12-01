// Verifies the ID token that Google Identity Services hands to the page after the visitor picks an account.
// The token is a JWT signed by Google (RS256): signature, issuer, audience and expiry are all checked here,
// so the browser cannot make one up. No library: Node's crypto and Google's public keys.

import { createPublicKey, verify } from 'node:crypto';
import { ApiError } from './http.js';

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = new Set(['accounts.google.com', 'https://accounts.google.com']);

export const googleClientId = () => (process.env.GOOGLE_CLIENT_ID || '').trim();

let cache = { keys: null, until: 0 };
const googleKeys = async () => {
  if (globalThis.__OFFMAPS_DEV_GOOGLE_KEYS__) return globalThis.__OFFMAPS_DEV_GOOGLE_KEYS__; // tests only
  if (cache.keys && Date.now() < cache.until) return cache.keys;
  const response = await fetch(CERTS_URL);
  if (!response.ok) throw new ApiError(502, 'google_unreachable', 'Google ne répond pas pour le moment : réessayez.');
  const maxAge = Number(/max-age=(\d+)/.exec(response.headers.get('cache-control') || '')?.[1] || 3600);
  cache = { keys: (await response.json()).keys, until: Date.now() + maxAge * 1000 };
  return cache.keys;
};

const decodePart = part => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

export const verifyGoogleCredential = async credential => {
  const clientId = googleClientId();
  if (!clientId) throw new ApiError(503, 'google_not_configured', 'La connexion Google n’est pas encore activée sur ce site.');
  const refused = new ApiError(401, 'google_invalid', 'Google n’a pas confirmé ce compte : réessayez.');
  const parts = String(credential || '').split('.');
  if (parts.length !== 3) throw refused;
  let header, claims;
  try { header = decodePart(parts[0]); claims = decodePart(parts[1]); } catch { throw refused; }
  if (header.alg !== 'RS256' || !header.kid) throw refused;
  const jwk = (await googleKeys()).find(key => key.kid === header.kid);
  if (!jwk) throw refused;
  const signed = Buffer.from(`${parts[0]}.${parts[1]}`);
  const good = verify('RSA-SHA256', signed, createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
  if (!good) throw refused;
  const now = Math.floor(Date.now() / 1000);
  if (!ISSUERS.has(claims.iss) || claims.aud !== clientId || !(claims.exp > now - 30)) throw refused;
  if (!claims.sub || !claims.email || claims.email_verified === false || claims.email_verified === 'false') throw refused;
  return {
    sub: String(claims.sub),
    email: String(claims.email).toLowerCase(),
    prenom: String(claims.given_name || String(claims.email).split('@')[0]),
    nom: String(claims.family_name || ''),
  };
};
