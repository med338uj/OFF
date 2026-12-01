// POST /api/auth/login { email, password } — checks the password against its bcrypt hash and opens a session.
import { ApiError, readJson, route, send } from '../_lib/http.js';
import { query } from '../_lib/db.js';
import { randomBytes } from 'node:crypto';
import { assertConfigured, assertNotThrottled, checkPassword, clearFailures, hashPassword, isEmail, normaliseEmail, noteFailure, publicUser, startSession } from '../_lib/accounts.js';

// compared against when the email is unknown, so both cases take about the same time to answer
let dummy;
const dummyHash = () => (dummy ??= hashPassword(randomBytes(18).toString('hex')));

export default route('POST', async (req, res) => {
  assertConfigured();
  const body = await readJson(req);
  const email = normaliseEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!isEmail(email) || !password) throw new ApiError(400, 'missing', 'Entrez votre email et votre mot de passe.');

  await assertNotThrottled(email);
  const { rows } = await query(`SELECT * FROM users WHERE email = $1`, [email]);
  const user = rows[0];
  if (user && !user.password_hash) throw new ApiError(401, 'use_google', 'Ce compte utilise Google : connectez-vous avec le bouton Google.');
  const good = await checkPassword(password.slice(0, 200), user ? user.password_hash : await dummyHash());
  if (!user || !good) {
    await noteFailure(email);
    throw new ApiError(401, 'bad_credentials', 'Email ou mot de passe incorrect.');
  }
  await clearFailures(email);
  await startSession(req, res, user.id);
  send(res, 200, { user: publicUser(user) });
});
