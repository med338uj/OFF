// POST /api/ticket { code } — the signed-in member pastes the request code given on the universe page:
// the request (and the journey the crew prepared under that code, if any) is linked to their account,
// and the tracker switches to that journey. A code already linked to someone else stays theirs.
import { ApiError, readJson, route, send } from './_lib/http.js';
import { query } from './_lib/db.js';
import { assertConfigured, assertNotThrottled, currentUser, noteFailure } from './_lib/accounts.js';
import { tripOf } from './trip.js';

const CODE = /^M[A-HJKMNP-Z2-9]{4}$/;

export default route('POST', async (req, res) => {
  assertConfigured();
  const user = await currentUser(req);
  if (!user) throw new ApiError(401, 'signed_out', 'Vous n’êtes pas connecté.');
  const code = String((await readJson(req)).code || '').trim().toUpperCase().replace(/[\s.-]/g, '');
  if (!CODE.test(code)) throw new ApiError(400, 'bad_code', 'Code invalide.');
  // codes are short: guessing is slowed down per member, like passwords
  const key = `ticket:${user.id}`;
  await assertNotThrottled(key);
  const booking = await query(
    `UPDATE bookings SET user_id = $2, linked_at = now() WHERE code = $1 AND (user_id IS NULL OR user_id = $2) RETURNING code, univers`,
    [code, user.id],
  );
  const trip = await query(
    `UPDATE trips SET user_id = $2 WHERE code = $1 AND (user_id IS NULL OR user_id = $2)
      RETURNING label, depart_at, arrive_at, stops`,
    [code, user.id],
  );
  if (!booking.rows[0] && !trip.rows[0]) {
    await noteFailure(key);
    throw new ApiError(404, 'unknown_code', 'Code introuvable.');
  }
  const ticket = booking.rows[0] ? { code, univers: booking.rows[0].univers } : { code, univers: '' };
  // several rows may share the code (one journey per leg): the one under way, else the next
  const journeys = trip.rows.sort((a, b) => new Date(a.depart_at) - new Date(b.depart_at));
  const now = Date.now();
  const current = journeys.find(row => new Date(row.arrive_at) > now) ?? journeys.at(-1);
  send(res, 200, { ticket, trip: tripOf(current) });
});
