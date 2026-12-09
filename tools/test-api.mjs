// Checks the account API end to end on a throw-away in-memory Postgres:  node tools/test-api.mjs
// Sign-up, sign-in, wrong password, throttling, sessions, sign-out, Google token verification, trip data,
// ticket requests and the request code that links a journey to a member.
// No network: Google's keys are replaced by a key pair generated here.

import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
globalThis.__OFFMAPS_DEV_DB__ = db;
process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
globalThis.__OFFMAPS_DEV_GOOGLE_KEYS__ = [{ ...publicKey.export({ format: 'jwk' }), kid: 'test-key', alg: 'RS256', use: 'sig' }];

// gift cards: nothing is sent, messages are written to a throw-away outbox
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as joinPath } from 'node:path';
globalThis.__OFFMAPS_DEV_OUTBOX__ = mkdtempSync(joinPath(tmpdir(), 'offmaps-outbox-'));

const load = async name => (await import(`../api/${name}.js`)).default;
const handlers = {};
for (const name of ['auth/config', 'auth/signup', 'auth/login', 'auth/google', 'auth/me', 'auth/logout', 'auth/profile', 'gift', 'trip', 'booking', 'ticket']) handlers[name] = await load(name);

let jar = '';
const call = async (name, method, body, { origin = 'http://localhost:4173', cookie = jar } = {}) => {
  const headers = { host: 'localhost:4173', ...(origin ? { origin } : {}), ...(cookie ? { cookie } : {}) };
  const req = { method, headers, body };
  const out = { status: 0, headers: {}, json: null };
  const res = {
    set statusCode(value) { out.status = value; },
    setHeader(key, value) { out.headers[key.toLowerCase()] = value; },
    end(text) { out.json = JSON.parse(text); },
  };
  await handlers[name](req, res);
  const set = out.headers['set-cookie'];
  if (set) jar = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
  return out;
};
const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const googleToken = (claims, key = privateKey) => {
  const head = b64({ alg: 'RS256', kid: 'test-key', typ: 'JWT' });
  const payload = b64({ iss: 'https://accounts.google.com', aud: process.env.GOOGLE_CLIENT_ID, exp: Math.floor(Date.now() / 1000) + 600, email_verified: true, ...claims });
  return `${head}.${payload}.${sign('RSA-SHA256', Buffer.from(`${head}.${payload}`), key).toString('base64url')}`;
};
const step = (label, fn) => fn().then(() => console.log('ok  ', label));

await step('config reports accounts on and the Google client ID', async () => {
  const r = await call('auth/config', 'GET');
  assert.equal(r.status, 200); assert.equal(r.json.accounts, true); assert.equal(r.json.googleClientId, process.env.GOOGLE_CLIENT_ID);
});
await step('sign-up refuses a short password and a bad email', async () => {
  assert.equal((await call('auth/signup', 'POST', { nom: 'El Amrani', prenom: 'Youssef', email: 'youssef@example.com', password: 'court' })).json.error, 'weak_password');
  assert.equal((await call('auth/signup', 'POST', { nom: 'El Amrani', prenom: 'Youssef', email: 'pas-un-email', password: 'motdepasse1' })).json.error, 'bad_email');
});
await step('sign-up creates the account and opens a session', async () => {
  const r = await call('auth/signup', 'POST', { nom: 'El Amrani', prenom: 'Youssef', email: ' Youssef@Example.com ', password: 'motdepasse1' });
  assert.equal(r.status, 201); assert.equal(r.json.user.email, 'youssef@example.com'); assert.equal(r.json.user.provider, 'email');
  assert.match(r.headers['set-cookie'], /^offmaps_session=[\w-]{40,}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000$/);
});
await step('the password is stored as a bcrypt hash, never in clear; the session token only as a SHA-256', async () => {
  const { rows } = await db.query('SELECT password_hash FROM users');
  assert.match(rows[0].password_hash, /^\$2[aby]\$12\$.{53}$/);
  assert.ok(!JSON.stringify(rows).includes('motdepasse1'));
  const sessions = await db.query('SELECT token_hash FROM sessions');
  assert.match(sessions.rows[0].token_hash, /^[0-9a-f]{64}$/);
  assert.ok(!jar.includes(sessions.rows[0].token_hash));
});
await step('me returns the member; a second sign-up with the same email is refused', async () => {
  assert.equal((await call('auth/me', 'GET')).json.user.prenom, 'Youssef');
  assert.equal((await call('auth/signup', 'POST', { nom: 'X', prenom: 'Y', email: 'youssef@example.com', password: 'motdepasse2' })).status, 409);
});
await step('sign-out closes the session on the server', async () => {
  const old = jar;
  assert.equal((await call('auth/logout', 'POST', {})).status, 200);
  assert.equal(jar, '');
  assert.equal((await call('auth/me', 'GET', undefined, { cookie: old })).json.user, null);
});
await step('sign-in: wrong password and unknown email give the same answer; the right password works', async () => {
  const wrong = await call('auth/login', 'POST', { email: 'youssef@example.com', password: 'mauvais-mot' });
  const unknown = await call('auth/login', 'POST', { email: 'personne@example.com', password: 'mauvais-mot' });
  assert.equal(wrong.status, 401); assert.equal(unknown.status, 401); assert.equal(wrong.json.message, unknown.json.message);
  const good = await call('auth/login', 'POST', { email: 'YOUSSEF@example.com', password: 'motdepasse1' });
  assert.equal(good.status, 200); assert.equal(good.json.user.nom, 'El Amrani');
  assert.equal((await call('auth/me', 'GET')).json.user.email, 'youssef@example.com');
});
await step('a request from another site is refused (same-origin check)', async () => {
  assert.equal((await call('auth/login', 'POST', { email: 'youssef@example.com', password: 'motdepasse1' }, { origin: 'https://ailleurs.example' })).status, 403);
  assert.equal((await call('auth/logout', 'POST', {}, { origin: '' })).status, 403);
});
await step('eight failed sign-ins lock the email for a while', async () => {
  for (let i = 0; i < 8; i++) await call('auth/login', 'POST', { email: 'cible@example.com', password: 'essai-' + i });
  assert.equal((await call('auth/login', 'POST', { email: 'cible@example.com', password: 'essai-9' })).status, 429);
});
await step('Google: a valid token opens (and creates) the account', async () => {
  await call('auth/logout', 'POST', {});
  const r = await call('auth/google', 'POST', { credential: googleToken({ sub: '1122334455', email: 'Salma@gmail.com', given_name: 'Salma', family_name: 'Bennani' }) });
  assert.equal(r.status, 200); assert.equal(r.json.user.email, 'salma@gmail.com'); assert.equal(r.json.user.provider, 'google');
  assert.equal((await call('auth/me', 'GET')).json.user.prenom, 'Salma');
  const again = await call('auth/google', 'POST', { credential: googleToken({ sub: '1122334455', email: 'salma@gmail.com', given_name: 'Salma' }) });
  assert.equal(again.status, 200);
  assert.equal((await db.query(`SELECT count(*)::int AS n FROM users WHERE email = 'salma@gmail.com'`)).rows[0].n, 1);
});
await step('Google: forged, expired, wrong-audience and unverified tokens are refused', async () => {
  const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  const base = { sub: '999', email: 'pirate@gmail.com' };
  for (const token of [
    googleToken(base, other),
    googleToken({ ...base, exp: Math.floor(Date.now() / 1000) - 3600 }),
    googleToken({ ...base, aud: 'autre-client.apps.googleusercontent.com' }),
    googleToken({ ...base, iss: 'https://evil.example' }),
    googleToken({ ...base, email_verified: false }),
    'pas.un.jeton',
  ]) assert.equal((await call('auth/google', 'POST', { credential: token })).status, 401);
  // a password account trying the password form on a Google-only account gets a clear hint
  assert.equal((await call('auth/login', 'POST', { email: 'salma@gmail.com', password: 'nimporte-quoi' })).json.error, 'use_google');
});
await step('Google with the email of a password account takes it over: old password and old sessions stop working', async () => {
  await call('auth/login', 'POST', { email: 'youssef@example.com', password: 'motdepasse1' });
  const oldSession = jar;
  const r = await call('auth/google', 'POST', { credential: googleToken({ sub: '555', email: 'youssef@example.com', given_name: 'Youssef' }) });
  assert.equal(r.status, 200); assert.equal(r.json.user.provider, 'google'); assert.equal(r.json.user.nom, 'El Amrani');
  const row = (await db.query(`SELECT google_sub, password_hash FROM users WHERE email = 'youssef@example.com'`)).rows[0];
  assert.equal(row.google_sub, '555'); assert.equal(row.password_hash, null);
  assert.equal((await call('auth/me', 'GET', undefined, { cookie: oldSession })).json.user, null);
  assert.equal((await call('auth/me', 'GET')).json.user.email, 'youssef@example.com');
});
await step('trip: none by default, then the journey under way', async () => {
  assert.equal((await call('trip', 'GET')).json.trip, null);
  const hour = 3_600_000, t0 = Date.now() - 2 * hour;
  const stops = [{ name: 'Casablanca', at: new Date(t0).toISOString(), lat: 33.57, lng: -7.59 }, { name: 'Fès', at: new Date(t0 + 4 * hour).toISOString() }, { name: 'Ifrane', at: new Date(t0 + 5 * hour).toISOString() }];
  await db.query(`INSERT INTO trips (user_id, label, depart_at, arrive_at, stops) SELECT id, 'Ticket Atlas', $1, $2, $3::jsonb FROM users WHERE email = 'youssef@example.com'`, [stops[0].at, stops[2].at, JSON.stringify(stops)]);
  const r = await call('trip', 'GET');
  assert.equal(r.json.trip.stops.length, 3); assert.equal(r.json.trip.stops[2].name, 'Ifrane'); assert.equal(r.json.trip.stops[0].lat, 33.57);
  await call('auth/logout', 'POST', {});
  assert.equal((await call('trip', 'GET')).status, 401);
});
await step('booking: issues a request code without an account and keeps the request', async () => {
  assert.equal((await call('booking', 'POST', { univers: 'Atlas', email: 'pas-un-email' }, { cookie: '' })).json.error, 'bad_email');
  const r = await call('booking', 'POST', { univers: 'Atlas', adultes: 2, enfants: 1, nom: 'Salma B.', telephone: '+212 600', email: 'Salma@Example.com', ville: 'Fès', dates: '' }, { cookie: '' });
  assert.equal(r.status, 201); assert.match(r.json.code, /^M[A-HJKMNP-Z2-9]{4}$/);
  const { rows } = await db.query('SELECT univers, adultes, enfants, email, user_id FROM bookings WHERE code = $1', [r.json.code]);
  assert.deepEqual({ ...rows[0] }, { univers: 'Atlas', adultes: 2, enfants: 1, email: 'salma@example.com', user_id: null });
  assert.equal((await call('booking', 'POST', { univers: 'Atlas', email: 'a@example.com' }, { origin: 'https://evil.example', cookie: '' })).status, 403);
  globalThis.__code = r.json.code;
});
await step('ticket: the code links the request and the journey prepared under it to the member', async () => {
  const code = globalThis.__code;
  assert.equal((await call('ticket', 'POST', { code }, { cookie: '' })).status, 401);
  await call('auth/signup', 'POST', { nom: 'B.', prenom: 'Salma', email: 'salma@example.com', password: 'motdepasse3' });
  assert.equal((await call('ticket', 'POST', { code: 'XYZ' })).json.error, 'bad_code');
  assert.equal((await call('ticket', 'POST', { code: 'MZZZZ' })).status, 404);
  // the crew prepares the journey under the code, before the traveller links it
  const hour = 3_600_000, t0 = Date.now() - hour;
  const stops = [{ name: 'Fès', at: new Date(t0).toISOString() }, { name: 'Ifrane', at: new Date(t0 + 2 * hour).toISOString() }, { name: 'Azrou', at: new Date(t0 + 3 * hour).toISOString() }];
  await db.query(`INSERT INTO trips (code, label, depart_at, arrive_at, stops) VALUES ($1, 'Ticket Atlas', $2, $3, $4::jsonb)`, [code, stops[0].at, stops[2].at, JSON.stringify(stops)]);
  const r = await call('ticket', 'POST', { code: ' ' + code.toLowerCase() + ' ' });
  assert.equal(r.status, 200); assert.deepEqual(r.json.ticket, { code, univers: 'Atlas' }); assert.equal(r.json.trip.stops[1].name, 'Ifrane');
  const t = await call('trip', 'GET');
  assert.deepEqual(t.json.ticket, { code, univers: 'Atlas' }); assert.equal(t.json.trip.stops[2].name, 'Azrou');
});
await step('ticket: a code linked by one member stays theirs', async () => {
  const code = globalThis.__code;
  await call('auth/logout', 'POST', {});
  await call('auth/signup', 'POST', { nom: 'Autre', prenom: 'Membre', email: 'autre@example.com', password: 'motdepasse2' });
  assert.equal((await call('ticket', 'POST', { code })).status, 404);
  assert.equal((await call('trip', 'GET')).json.ticket, null);
});
await step('profile: the chosen emoji is saved on the account and comes back at the next sign-in', async () => {
  assert.equal((await call('auth/profile', 'POST', { avatar: '🐪' }, { cookie: '' })).status, 401);
  assert.equal((await call('auth/profile', 'POST', { avatar: '<b>' })).json.error, 'bad_avatar');
  assert.equal((await call('auth/profile', 'POST', { avatar: 'abc' })).status, 400);
  const r = await call('auth/profile', 'POST', { avatar: '🏄🏽‍♀️' });
  assert.equal(r.status, 200); assert.equal(r.json.user.avatar, '🏄🏽‍♀️');
  await call('auth/logout', 'POST', {});
  const back = await call('auth/login', 'POST', { email: 'autre@example.com', password: 'motdepasse2' });
  assert.equal(back.json.user.avatar, '🏄🏽‍♀️');
  assert.equal((await call('auth/me', 'GET')).json.user.avatar, '🏄🏽‍♀️');
});
const giftBody = over => ({
  senderFirst: 'Mohamed', senderLast: 'Bakkouri', senderEmail: 'mohamed@example.com',
  recipientFirst: 'Aya', recipientLast: 'Tehhoune', recipientEmail: 'aya@example.com', recipientPhone: '+212 6 12 34 56 78',
  destination: 'La Mer · Essaouira', date: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  startedAt: Date.now() - 20_000, website: '', ...over,
});
await step('gift: the PDF ticket goes to the person invited, a copy to the sender, a notice to the agency', async () => {
  globalThis.__OFFMAPS_DEV_SENT__ = [];
  const r = await call('gift', 'POST', giftBody(), { cookie: '' });
  assert.equal(r.status, 201); assert.match(r.json.reference, /^OFF-[A-HJKMNP-Z2-9]{6}$/); assert.equal(r.json.copySent, true);
  const [toRecipient, toSender, toAgency] = globalThis.__OFFMAPS_DEV_SENT__;
  assert.equal(toRecipient.to.address, 'aya@example.com'); assert.equal(toRecipient.bcc, undefined);
  assert.equal(toAgency.to, 'agence@example.test'); assert.match(toAgency.text, new RegExp(r.json.reference));
  assert.equal(toSender.to.address, 'mohamed@example.com');
  for (const mail of [toRecipient, toSender]) {
    const pdf = mail.attachments.find(file => file.contentType === 'application/pdf');
    assert.equal(pdf.filename, `billet-cadeau-${r.json.reference}.pdf`);
    assert.equal(pdf.content.subarray(0, 5).toString(), '%PDF-');
    assert.match(mail.html, /Essaouira — univers La Mer/); assert.match(mail.html, new RegExp(r.json.reference));
  }
  const { rows } = await db.query('SELECT destination, recipient_email FROM gifts WHERE reference = $1', [r.json.reference]);
  assert.deepEqual({ ...rows[0] }, { destination: 'Essaouira — univers La Mer', recipient_email: 'aya@example.com' });
});
await step('gift: a whole card can be offered too', async () => {
  const r = await call('gift', 'POST', giftBody({ destination: 'Sahara', recipientEmail: 'ali@example.com' }), { cookie: '' });
  assert.equal(r.status, 201);
});
await step('gift: checks, honeypot, minimum time, other sites and limits', async () => {
  globalThis.__OFFMAPS_DEV_SENT__ = [];
  const bad = await call('gift', 'POST', giftBody({ recipientEmail: 'pas-un-email', recipientPhone: '12', destination: 'Paris', date: '2020-01-01', senderFirst: '' }), { cookie: '' });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.json.fields).sort(), ['date', 'destination', 'recipientEmail', 'recipientPhone', 'senderFirst']);
  assert.equal((await call('gift', 'POST', giftBody({ recipientEmail: 'mohamed@example.com' }), { cookie: '' })).json.fields.recipientEmail.length > 0, true);
  const bot = await call('gift', 'POST', giftBody({ website: 'http://spam.example' }), { cookie: '' });
  assert.equal(bot.status, 201);
  assert.equal((await call('gift', 'POST', giftBody({ startedAt: Date.now() }), { cookie: '' })).json.error, 'too_fast');
  assert.equal((await call('gift', 'POST', giftBody(), { origin: 'https://evil.example', cookie: '' })).status, 403);
  assert.equal(globalThis.__OFFMAPS_DEV_SENT__.length, 0);
  // aya@example.com already received one: two more are allowed today, then it stops
  assert.equal((await call('gift', 'POST', giftBody(), { cookie: '' })).status, 201);
  assert.equal((await call('gift', 'POST', giftBody(), { cookie: '' })).status, 201);
  const limited = await call('gift', 'POST', giftBody({ recipientEmail: 'aya@example.com' }), { cookie: '' });
  assert.equal(limited.status, 429);
});
console.log('all account API checks passed');
