// Accounts and sessions.
// Passwords: bcrypt (a random salt per password is part of every hash), never stored or logged in clear.
// Sessions: a random 256-bit token in an HttpOnly cookie; the database only keeps its SHA-256, so a
// leaked sessions table cannot be replayed.

import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { query, isConfigured } from './db.js';
import { ApiError, readCookies, isSecure } from './http.js';

const COOKIE = 'offmaps_session';
const SESSION_DAYS = 30;
const BCRYPT_COST = 12;
const MAX_FAILED = 8;          // failed sign-ins tolerated per email…
const FAILED_WINDOW_MIN = 15;  // …over this many minutes

export const assertConfigured = () => {
  if (!isConfigured()) throw new ApiError(503, 'not_configured', 'Les comptes en ligne ne sont pas encore activés sur ce site.');
};

export const normaliseEmail = value => String(value || '').trim().toLowerCase();
export const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length <= 254;
export const cleanName = value => String(value || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80);

export const publicUser = row => ({
  email: row.email,
  nom: row.nom,
  prenom: row.prenom,
  avatar: row.avatar || '',
  provider: row.password_hash ? 'email' : 'google',
  since: new Date(row.created_at).toISOString(),
});

// one emoji (with its joiners and skin-tone or variation marks), nothing else: no letters, no markup
export const cleanAvatar = value => {
  const text = String(value ?? '').trim();
  if (text === '') return '';
  if (text.length > 16 || !/^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️)+$/u.test(text) || /^[0-9#*]+$/.test(text)) return null;
  return text;
};

export const hashPassword = password => bcrypt.hash(password, BCRYPT_COST);
export const checkPassword = (password, hash) => bcrypt.compare(password, hash);

export const assertPasswordRules = password => {
  if (typeof password !== 'string' || password.length < 8) throw new ApiError(400, 'weak_password', 'Le mot de passe doit contenir au moins 8 caractères.');
  // bcrypt reads the first 72 bytes only: longer passwords are refused rather than silently cut
  if (Buffer.byteLength(password, 'utf8') > 72) throw new ApiError(400, 'long_password', 'Le mot de passe est trop long (72 caractères au maximum).');
};

const hashToken = token => createHash('sha256').update(token).digest('hex');

const cookie = (req, value, maxAge) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isSecure(req) ? '; Secure' : ''}`;

export const startSession = async (req, res, userId) => {
  const token = randomBytes(32).toString('base64url');
  await query(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + ($3 || ' days')::interval)`, [hashToken(token), userId, String(SESSION_DAYS)]);
  // old sessions are swept as people sign in: no scheduled job needed
  await query(`DELETE FROM sessions WHERE expires_at < now()`);
  res.setHeader('Set-Cookie', cookie(req, token, SESSION_DAYS * 86_400));
};

export const endSession = async (req, res) => {
  const token = readCookies(req)[COOKIE];
  if (token && isConfigured()) await query(`DELETE FROM sessions WHERE token_hash = $1`, [hashToken(token)]);
  res.setHeader('Set-Cookie', cookie(req, '', 0));
};

/** The signed-in user's row, or null. */
export const currentUser = async req => {
  const token = readCookies(req)[COOKIE];
  if (!token || !isConfigured()) return null;
  const { rows } = await query(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
};

// ---- basic protection against password guessing ---------------------------------------------
export const assertNotThrottled = async key => {
  const { rows } = await query(`SELECT count(*)::int AS n FROM login_attempts WHERE key = $1 AND at > now() - ($2 || ' minutes')::interval`, [key, String(FAILED_WINDOW_MIN)]);
  if (rows[0].n >= MAX_FAILED) throw new ApiError(429, 'throttled', `Trop de tentatives : réessayez dans ${FAILED_WINDOW_MIN} minutes.`);
};
export const noteFailure = async key => {
  await query(`INSERT INTO login_attempts (key) VALUES ($1)`, [key]);
  await query(`DELETE FROM login_attempts WHERE at < now() - interval '1 day'`);
};
export const clearFailures = key => query(`DELETE FROM login_attempts WHERE key = $1`, [key]);
