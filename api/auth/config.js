// GET /api/auth/config — what the page needs to know before showing the sign-in panel:
// whether online accounts are switched on (a database is connected) and the public Google client ID.
import { route, send } from '../_lib/http.js';
import { isConfigured } from '../_lib/db.js';
import { googleClientId } from '../_lib/google.js';

export default route('GET', async (req, res) => {
  send(res, 200, { accounts: isConfigured(), googleClientId: googleClientId() });
});
