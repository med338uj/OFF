// GET /api/auth/me — the signed-in member, read from the session cookie ({ user: null } when signed out).
import { route, send } from '../_lib/http.js';
import { currentUser, publicUser } from '../_lib/accounts.js';

export default route('GET', async (req, res) => {
  const user = await currentUser(req);
  send(res, 200, { user: user ? publicUser(user) : null });
});
