// GET /api/trip — the signed-in member's current (or next) journey, for the tracker on the ONmaps page.
// A journey is one row of the `trips` table: departure and arrival times, and an ordered list of stops
//   [{ "name": "Casablanca", "at": "2026-12-12T07:00:00Z", "lat": 33.5731, "lng": -7.5898 }, …]
// first stop = starting point, last stop = destination; "at" is when the traveller reaches the stop.
import { ApiError, route, send } from './_lib/http.js';
import { query } from './_lib/db.js';
import { currentUser } from './_lib/accounts.js';

const cleanStops = stops => (Array.isArray(stops) ? stops : [])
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
  const row = rows[0];
  const stops = row ? cleanStops(typeof row.stops === 'string' ? JSON.parse(row.stops) : row.stops) : [];
  if (!row || stops.length < 2) { send(res, 200, { trip: null }); return; }
  send(res, 200, { trip: { label: row.label, departAt: new Date(row.depart_at).toISOString(), arriveAt: new Date(row.arrive_at).toISOString(), stops } });
});
