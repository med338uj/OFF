// POST /api/auth/profile — saves the profile emoji the signed-in member picked in ONMAP: { avatar }.
import { ApiError, readJson, route, send } from '../_lib/http.js';
import { query } from '../_lib/db.js';
import { assertConfigured, cleanAvatar, currentUser, publicUser } from '../_lib/accounts.js';

export default route('POST', async (req, res) => {
  assertConfigured();
  const user = await currentUser(req);
  if (!user) throw new ApiError(401, 'signed_out', 'Connectez-vous pour changer votre photo de profil.');
  const body = await readJson(req);
  const avatar = cleanAvatar(body.avatar);
  if (avatar === null) throw new ApiError(400, 'bad_avatar', 'Choisissez un emoji dans la liste.');
  const { rows } = await query('UPDATE users SET avatar = $1 WHERE id = $2 RETURNING *', [avatar, user.id]);
  send(res, 200, { user: publicUser(rows[0]) });
});
