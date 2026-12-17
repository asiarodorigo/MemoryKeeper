import { randomUUID } from 'node:crypto';
import { pool } from '../database/pool.js';
import { withTransaction } from '../database/transaction.js';
import { HttpError } from '../middleware/errors.js';

export async function listSessions(
  userId: string,
  playthroughId?: string,
): Promise<Record<string, unknown>[]> {
  const result = await pool.query(
    `SELECT id, playthrough_id AS "playthroughId",
            started_at AS "startedAt", ended_at AS "endedAt",
            duration_minutes AS "durationMinutes", notes
     FROM sessions
     WHERE user_id = $1 AND ($2::uuid IS NULL OR playthrough_id = $2)
     ORDER BY started_at DESC
     LIMIT 100`,
    [userId, playthroughId ?? null],
  );
  return result.rows;
}

export async function startSession(
  userId: string,
  playthroughId: string,
  input: { startedAt?: string; notes?: string },
): Promise<Record<string, unknown>> {
  const id = randomUUID();
  return withTransaction(async (client) => {
    const inserted = await client.query(
      `INSERT INTO sessions (id, user_id, playthrough_id, started_at, notes)
       SELECT $1, p.user_id, p.id, $3, $4
       FROM playthroughs p
       WHERE p.id = $2 AND p.user_id = $5
       RETURNING id, playthrough_id AS "playthroughId",
                 started_at AS "startedAt", ended_at AS "endedAt",
                 duration_minutes AS "durationMinutes", notes`,
      [id, playthroughId, input.startedAt ?? new Date().toISOString(), input.notes ?? '', userId],
    );
    if (!inserted.rows[0]) {
      throw new HttpError(404, 'The playthrough was not found.', 'PLAYTHROUGH_NOT_FOUND');
    }
    const context = await client.query<{ user_game_id: string; title: string }>(
      `SELECT p.user_game_id, g.title
       FROM playthroughs p
       JOIN user_games ug ON ug.id = p.user_game_id
       JOIN games g ON g.id = ug.game_id
       WHERE p.id = $1 AND p.user_id = $2`,
      [playthroughId, userId],
    );
    await client.query(
      `INSERT INTO activity_events
         (id, user_id, user_game_id, playthrough_id, type, title, source_label)
       VALUES ($1, $2, $3, $4, 'session', $5, $6)`,
      [
        randomUUID(),
        userId,
        context.rows[0].user_game_id,
        playthroughId,
        `Started a session in "${context.rows[0].title}"`,
        'Gaming session',
      ],
    );
    return inserted.rows[0];
  });
}

export async function updateSession(
  userId: string,
  sessionId: string,
  input: {
    endedAt?: string | null;
    durationMinutes?: number | null;
    notes?: string;
  },
): Promise<void> {
  const result = await pool.query(
    `UPDATE sessions SET
       ended_at = CASE WHEN $3 THEN $4 ELSE ended_at END,
       duration_minutes = CASE WHEN $5 THEN $6 ELSE duration_minutes END,
       notes = CASE WHEN $7 THEN $8 ELSE notes END
     WHERE id = $1 AND user_id = $2`,
    [
      sessionId,
      userId,
      input.endedAt !== undefined,
      input.endedAt ?? null,
      input.durationMinutes !== undefined,
      input.durationMinutes ?? null,
      input.notes !== undefined,
      input.notes ?? null,
    ],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The session was not found.', 'SESSION_NOT_FOUND');
  }
}

export async function deleteSession(userId: string, sessionId: string): Promise<void> {
  const result = await pool.query(
    'DELETE FROM sessions WHERE id = $1 AND user_id = $2',
    [sessionId, userId],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The session was not found.', 'SESSION_NOT_FOUND');
  }
}
