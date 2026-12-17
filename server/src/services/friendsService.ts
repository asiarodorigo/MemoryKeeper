import { pool } from '../database/pool.js';
import { HttpError } from '../middleware/errors.js';

function orderedPair(userId: string, friendId: string): [string, string] {
  return userId.toLowerCase() < friendId.toLowerCase()
    ? [userId, friendId]
    : [friendId, userId];
}

export async function listFriends(userId: string): Promise<Record<string, unknown>[]> {
  const result = await pool.query(
    `SELECT
       f.status,
       f.requested_by_user_id AS "requestedByUserId",
       f.created_at AS "createdAt",
       CASE WHEN f.user_low = $1 THEN u_high.id ELSE u_low.id END AS "userId",
       CASE WHEN f.user_low = $1 THEN u_high.display_name ELSE u_low.display_name END AS "displayName",
       CASE WHEN f.user_low = $1 THEN u_high.nickname ELSE u_low.nickname END AS "nickname",
       (f.requested_by_user_id = $1) AS "requestedByMe"
     FROM friends f
     JOIN users u_low ON u_low.id = f.user_low
     JOIN users u_high ON u_high.id = f.user_high
     WHERE f.user_low = $1 OR f.user_high = $1
     ORDER BY f.updated_at DESC`,
    [userId],
  );
  return result.rows;
}

export async function sendFriendRequest(
  userId: string,
  nickname: string,
): Promise<void> {
  const target = await pool.query<{ id: string }>(
    'SELECT id FROM users WHERE lower(nickname) = lower($1)',
    [nickname.startsWith('@') ? nickname : `@${nickname}`],
  );
  const friendId = target.rows[0]?.id;
  if (!friendId || friendId === userId) {
    throw new HttpError(404, 'The player could not be found.', 'PLAYER_NOT_FOUND');
  }
  const [userLow, userHigh] = orderedPair(userId, friendId);
  const result = await pool.query(
    `INSERT INTO friends (user_low, user_high, requested_by_user_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_low, user_high) DO NOTHING`,
    [userLow, userHigh, userId],
  );
  if (result.rowCount === 0) {
    throw new HttpError(409, 'A relationship already exists for these players.', 'FRIEND_REQUEST_EXISTS');
  }
}

export async function acceptFriendRequest(
  userId: string,
  friendId: string,
): Promise<void> {
  const [userLow, userHigh] = orderedPair(userId, friendId);
  const result = await pool.query(
    `UPDATE friends SET status = 'accepted', updated_at = now()
     WHERE user_low = $1 AND user_high = $2
       AND requested_by_user_id <> $3 AND status = 'pending'`,
    [userLow, userHigh, userId],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The pending friend request was not found.', 'FRIEND_REQUEST_NOT_FOUND');
  }
}

export async function removeFriend(
  userId: string,
  friendId: string,
): Promise<void> {
  const [userLow, userHigh] = orderedPair(userId, friendId);
  const result = await pool.query(
    `DELETE FROM friends WHERE user_low = $1 AND user_high = $2`,
    [userLow, userHigh],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The relationship was not found.', 'FRIEND_NOT_FOUND');
  }
}
