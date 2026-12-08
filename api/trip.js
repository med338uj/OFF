// GET /api/trip — the signed-in member's current (or next) journey, for the tracker on the ONmaps page,
// and the ticket they linked with their request code (see api/ticket.js).
// A journey is one row of the `trips` table: departure and arrival times, and an ordered list of stops
//   [{ "name": "Fès", "at": "2026-12-12T08:00:00Z", "lat": 34.0331, "lng": -5.0003 }, …]
// first stop = starting point, last stop = destination; "at" is when the traveller reaches the stop.
import { ApiError, route, send } from './_lib/http.js';
import { query } from './_lib/db.js';
import { currentUser } from './_lib/accounts.js';

export const cleanStops = stops => (Array.isArray(stops) ? stops : [])
  .filter(stop => stop && typeof stop.name === 'string' && !Number.isNaN(Date.parse(stop.at)))
  .map(stop => ({
    name: stop.name.slice(0, 60),
    at: new Date(stop.at).toISOString(),
    ...(Number.isFinite(stop.lat) && Number.isFinite(stop.lng) ? { lat: stop.lat, lng: stop.lng } : {}),
  }));

export default route('GET', async (req, res) => {
  const user = await currentUser(req);
  if (!user) throw new ApiError(401, 'signed_out', 'Vous n’êtes pas connecté.');
  // the journey under way, else the next one, else the most recent one finished in the last two days
  const { rows } = await query(
    `SELECT label, depart_at, arrive_at, stops FROM trips
      WHERE user_id = $1 AND arrive_at > now() - interval '2 days'
      ORDER BY (depart_at <= now() AND arrive_at >= now()) DESC, depart_at ASC LIMIT 1`,
    [user.id],
  );
  // the ticket the member linked last (request code pasted next to the thread)
  const linked = await query(`SELECT code, univers FROM bookings WHERE user_id = $1 ORDER BY linked_at DESC NULLS LAST LIMIT 1`, [user.id]);
  const ticket = linked.rows[0] ? { code: linked.rows[0].code, univers: linked.rows[0].univers } : null;
  send(res, 200, { trip: tripOf(rows[0]), ticket });
});

export const tripOf = row => {
  const stops = row ? cleanStops(typeof row.stops === 'string' ? JSON.parse(row.stops) : row.stops) : [];
  if (!row || stops.length < 2) return null;
  return { label: row.label, departAt: new Date(row.depart_at).toISOString(), arriveAt: new Date(row.arrive_at).toISOString(), stops };
};
