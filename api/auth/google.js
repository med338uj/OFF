// POST /api/auth/google { credential } — the ID token Google returns once the visitor has picked an account.
// The token is verified on the server, then the matching account is opened (created on the first visit).
import { readJson, route, send } from '../_lib/http.js';
import { query } from '../_lib/db.js';
import { assertConfigured, cleanName, publicUser, startSession } from '../_lib/accounts.js';
import { verifyGoogleCredential } from '../_lib/google.js';

export default route('POST', async (req, res) => {
  assertConfigured();
  const body = await readJson(req);
  const google = await verifyGoogleCredential(body.credential);

  let { rows } = await query(`SELECT * FROM users WHERE google_sub = $1 OR email = $2 ORDER BY (google_sub = $1) DESC NULLS LAST LIMIT 1`, [google.sub, google.email]);
  let user = rows[0];
  if (!user) {
    ({ rows } = await query(
      `INSERT INTO users (email, nom, prenom, google_sub) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET google_sub = EXCLUDED.google_sub RETURNING *`,
      [google.email, cleanName(google.nom), cleanName(google.prenom), google.sub],
    ));
    user = rows[0];
  } else if (!user.google_sub) {
    // An email + password account already uses this address. Sign-up does not verify addresses, so that
    // password may have been set by someone else: Google (which has verified the address) becomes the
    // only way in, and every session opened with the old password is closed.
    ({ rows } = await query(`UPDATE users SET google_sub = $1, password_hash = NULL WHERE id = $2 RETURNING *`, [google.sub, user.id]));
    user = rows[0];
    await query(`DELETE FROM sessions WHERE user_id = $1`, [user.id]);
  }
  await startSession(req, res, user.id);
  send(res, 200, { user: publicUser(user) });
});
