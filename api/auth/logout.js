// POST /api/auth/logout — closes the session on the server and clears the cookie.
import { route, send } from '../_lib/http.js';
import { endSession } from '../_lib/accounts.js';

export default route('POST', async (req, res) => {
  await endSession(req, res);
  send(res, 200, { ok: true });
});
