import { randomUUID } from 'node:crypto';
import { pool } from '../database/pool.js';
import { withTransaction } from '../database/transaction.js';
import { HttpError } from '../middleware/errors.js';

export type DiaryCategory = 'note' | 'event' | 'reminder' | 'lore' | 'screenshot';
export type ContentVisibility = 'private' | 'friends' | 'public';

export interface DiaryEntryInput {
  category?: DiaryCategory;
  title?: string;
  content: string;
  locationOrCharacter?: string;
  sessionId?: string;
  screenshotSceneId?: string;
  screenshotCaption?: string;
  isPinned?: boolean;
  visibility?: ContentVisibility;
}

export interface DiaryEntryPatch {
  category?: DiaryCategory;
  title?: string | null;
  content?: string;
  locationOrCharacter?: string | null;
  screenshotSceneId?: string | null;
  screenshotCaption?: string | null;
  isPinned?: boolean;
  visibility?: ContentVisibility;
}

const ENTRY_SELECT = `
  SELECT e.id, e.playthrough_id AS "playthroughId", g.id AS "gameId",
         g.title AS "gameTitle", e.category, e.title, e.content,
         e.location_or_character AS "locationOrCharacter",
         e.screenshot_scene_id AS "screenshotSceneId",
         e.screenshot_caption AS "screenshotCaption",
         e.session_id AS "sessionId", e.is_pinned AS "isPinned",
         e.visibility, e.created_at AS "createdAt",
         e.updated_at AS "updatedAt"
  FROM diary_entries e
  JOIN playthroughs p ON p.id = e.playthrough_id
  JOIN user_games ug ON ug.id = p.user_game_id
  JOIN games g ON g.id = ug.game_id
`;

export async function listDiaryEntries(
  userId: string,
  options: { gameId?: string; limit: number; offset: number },
): Promise<Record<string, unknown>[]> {
  const result = await pool.query(
    `${ENTRY_SELECT}
     WHERE e.user_id = $1 AND ($2::uuid IS NULL OR g.id = $2)
     ORDER BY e.created_at DESC
     LIMIT $3 OFFSET $4`,
    [userId, options.gameId ?? null, options.limit, options.offset],
  );
  return result.rows;
}

export async function listSharedDiaryEntries(
  viewerId: string,
  gameId: string,
  limit: number,
  offset: number,
): Promise<Record<string, unknown>[]> {
  const result = await pool.query(
    `${ENTRY_SELECT}
     WHERE g.id = $1 AND e.user_id <> $2
       AND (
         e.visibility = 'public'
         OR (
           e.visibility = 'friends'
           AND EXISTS (
             SELECT 1 FROM friends f
             WHERE f.status = 'accepted'
               AND (
                 (f.user_low = e.user_id AND f.user_high = $2)
                 OR (f.user_high = e.user_id AND f.user_low = $2)
               )
           )
         )
       )
     ORDER BY e.created_at DESC
     LIMIT $3 OFFSET $4`,
    [gameId, viewerId, limit, offset],
  );
  return result.rows;
}

export async function createDiaryEntry(
  userId: string,
  playthroughId: string,
  input: DiaryEntryInput,
): Promise<Record<string, unknown>> {
  return withTransaction(async (client) => {
    const context = await client.query<{
      user_game_id: string;
      game_title: string;
      game_id: string;
    }>(
      `SELECT p.user_game_id, g.title AS game_title, g.id AS game_id
       FROM playthroughs p
       JOIN user_games ug ON ug.id = p.user_game_id
       JOIN games g ON g.id = ug.game_id
       WHERE p.id = $1 AND p.user_id = $2`,
      [playthroughId, userId],
    );
    if (!context.rows[0]) {
      throw new HttpError(404, 'The playthrough was not found.', 'PLAYTHROUGH_NOT_FOUND');
    }

    const id = randomUUID();
    const inserted = await client.query(
      `INSERT INTO diary_entries
         (id, user_id, user_game_id, playthrough_id, session_id, category,
          title, content, location_or_character, screenshot_scene_id,
          screenshot_caption, is_pinned, visibility)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING id, playthrough_id AS "playthroughId", category, title, content,
                 location_or_character AS "locationOrCharacter",
                 screenshot_scene_id AS "screenshotSceneId",
                 screenshot_caption AS "screenshotCaption",
                 session_id AS "sessionId", is_pinned AS "isPinned",
                 visibility, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        id,
        userId,
        context.rows[0].user_game_id,
        playthroughId,
        input.sessionId ?? null,
        input.category ?? 'note',
        input.title?.trim() || null,
        input.content.trim(),
        input.locationOrCharacter?.trim() || null,
        input.screenshotSceneId ?? null,
        input.screenshotCaption?.trim() || null,
        input.isPinned ?? false,
        input.visibility ?? 'private',
      ],
    );
    await client.query(
      `INSERT INTO activity_events
         (id, user_id, user_game_id, playthrough_id, type, title, detail, source_label)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        randomUUID(),
        userId,
        context.rows[0].user_game_id,
        playthroughId,
        input.category === 'event' ? 'event' : 'manual_note',
        input.title?.trim() || 'Added a diary memory',
        input.content.trim().slice(0, 145),
        'Personal diary',
      ],
    );

    return {
      ...inserted.rows[0],
      gameTitle: context.rows[0].game_title,
      gameId: context.rows[0].game_id,
    };
  });
}

export async function updateDiaryEntry(
  userId: string,
  entryId: string,
  input: DiaryEntryPatch,
): Promise<void> {
  const result = await pool.query(
    `UPDATE diary_entries SET
       category = CASE WHEN $3 THEN $4 ELSE category END,
       title = CASE WHEN $5 THEN $6 ELSE title END,
       content = CASE WHEN $7 THEN $8 ELSE content END,
       location_or_character = CASE WHEN $9 THEN $10 ELSE location_or_character END,
       screenshot_scene_id = CASE WHEN $11 THEN $12 ELSE screenshot_scene_id END,
       screenshot_caption = CASE WHEN $13 THEN $14 ELSE screenshot_caption END,
       is_pinned = CASE WHEN $15 THEN $16 ELSE is_pinned END,
       visibility = CASE WHEN $17 THEN $18 ELSE visibility END,
       updated_at = now()
     WHERE id = $1 AND user_id = $2`,
    [
      entryId,
      userId,
      input.category !== undefined,
      input.category ?? null,
      input.title !== undefined,
      input.title?.trim() || null,
      input.content !== undefined,
      input.content ?? null,
      input.locationOrCharacter !== undefined,
      input.locationOrCharacter?.trim() || null,
      input.screenshotSceneId !== undefined,
      input.screenshotSceneId ?? null,
      input.screenshotCaption !== undefined,
      input.screenshotCaption?.trim() || null,
      input.isPinned !== undefined,
      input.isPinned ?? null,
      input.visibility !== undefined,
      input.visibility ?? null,
    ],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The diary entry was not found.', 'DIARY_ENTRY_NOT_FOUND');
  }
}

export async function deleteDiaryEntry(
  userId: string,
  entryId: string,
): Promise<void> {
  const result = await pool.query(
    'DELETE FROM diary_entries WHERE id = $1 AND user_id = $2',
    [entryId, userId],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The diary entry was not found.', 'DIARY_ENTRY_NOT_FOUND');
  }
}
