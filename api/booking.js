// POST /api/booking — a ticket request from a universe page. Issues the request code (« M » + 4 characters,
// no I, L, O, 0 or 1) and keeps the request, so the traveller can paste the code in ONmaps from any device.
// No account needed; a signed-in member gets the ticket linked at once.
import { randomInt } from 'node:crypto';
import { ApiError, readJson, route, send } from './_lib/http.js';
import { query } from './_lib/db.js';
import { assertConfigured, currentUser, cleanName, isEmail, normaliseEmail } from './_lib/accounts.js';

const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const makeCode = () => 'M' + Array.from({ length: 4 }, () => CHARS[randomInt(CHARS.length)]).join('');
const text = (value, max) => cleanName(value).slice(0, max);
const count = (value, min, max) => Math.min(max, Math.max(min, Number.parseInt(value, 10) || min));

export default route('POST', async (req, res) => {
  assertConfigured();
  const body = await readJson(req);
  const email = normaliseEmail(body.email);
  if (!isEmail(email)) throw new ApiError(400, 'bad_email', 'Adresse email invalide.');
  const user = await currentUser(req);
  const values = [text(body.univers, 40), count(body.adultes, 1, 12), count(body.enfants, 0, 8), text(body.nom, 80), text(body.telephone, 40), email, text(body.ville, 80), text(body.dates, 120), user ? user.id : null];
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = makeCode();
    const { rows } = await query(
      `INSERT INTO bookings (code, univers, adultes, enfants, nom, telephone, email, ville, dates, user_id, linked_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CASE WHEN $10::bigint IS NULL THEN NULL ELSE now() END)
       ON CONFLICT (code) DO NOTHING RETURNING code`,
      [code, ...values],
    );
    if (rows[0]) { send(res, 201, { code: rows[0].code }); return; }
  }
  throw new ApiError(503, 'busy', 'Réessayez dans un instant.');
});
