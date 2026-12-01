// POST /api/auth/signup { nom, prenom, email, password } — creates the account and signs the visitor in.
import { ApiError, readJson, route, send } from '../_lib/http.js';
import { query } from '../_lib/db.js';
import { assertConfigured, assertPasswordRules, cleanName, hashPassword, isEmail, normaliseEmail, publicUser, startSession } from '../_lib/accounts.js';

export default route('POST', async (req, res) => {
  assertConfigured();
  const body = await readJson(req);
  const nom = cleanName(body.nom);
  const prenom = cleanName(body.prenom);
  const email = normaliseEmail(body.email);
  if (!nom || !prenom) throw new ApiError(400, 'missing_name', 'Votre nom et votre prénom sont nécessaires.');
  if (!isEmail(email)) throw new ApiError(400, 'bad_email', 'Cet email ne ressemble pas à un email valide.');
  assertPasswordRules(body.password);

  const existing = await query(`SELECT id FROM users WHERE email = $1`, [email]);
  if (existing.rows.length) throw new ApiError(409, 'exists', 'Un compte existe déjà avec cet email : connectez-vous.');

  const hash = await hashPassword(body.password);
  let created;
  try {
    created = await query(`INSERT INTO users (email, nom, prenom, password_hash) VALUES ($1, $2, $3, $4) RETURNING *`, [email, nom, prenom, hash]);
  } catch (error) {
    // two sign-ups with the same email at the same instant: the unique index decides
    if (error && error.code === '23505') throw new ApiError(409, 'exists', 'Un compte existe déjà avec cet email : connectez-vous.');
    throw error;
  }
  await startSession(req, res, created.rows[0].id);
  send(res, 201, { user: publicUser(created.rows[0]) });
});
