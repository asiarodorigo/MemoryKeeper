import { randomUUID } from 'node:crypto';
import { pool } from '../database/pool.js';
import { HttpError } from '../middleware/errors.js';
import type { ContentVisibility } from './diaryService.js';

export interface CommentInput {
  gameId: string;
  playthroughId?: string;
  content: string;
  visibility?: ContentVisibility;
  isSpoiler: boolean;
  spoilerContext?: string;
}

export interface CommentPatch {
  content?: string;
  visibility?: ContentVisibility;
  isSpoiler?: boolean;
  spoilerContext?: string | null;
}

export async function listComments(
  viewerId: string,
  gameId: string,
  limit: number,
  offset: number,
): Promise<Record<string, unknown>[]> {
  const result = await pool.query(
    `SELECT c.id, c.game_id AS "gameId",
            u.display_name AS "authorName", u.nickname AS "authorNickname",
            u.avatar_accent AS "authorAccent", c.content, c.visibility,
            c.is_spoiler AS "isSpoiler", c.spoiler_context AS "spoilerContext",
            c.created_at AS "createdAt",
            (c.author_user_id = $2) AS "isUserAuthored"
     FROM comments c
     JOIN users u ON u.id = c.author_user_id
     WHERE c.game_id = $1
       AND (
         c.author_user_id = $2
         OR c.visibility = 'public'
         OR (
           c.visibility = 'friends'
           AND EXISTS (
             SELECT 1 FROM friends f
             WHERE f.status = 'accepted'
               AND (
                 (f.user_low = c.author_user_id AND f.user_high = $2)
                 OR (f.user_high = c.author_user_id AND f.user_low = $2)
               )
           )
         )
       )
     ORDER BY c.created_at DESC
     LIMIT $3 OFFSET $4`,
    [gameId, viewerId, limit, offset],
  );
  return result.rows;
}

export async function createComment(
  authorId: string,
  input: CommentInput,
): Promise<Record<string, unknown>> {
  const id = randomUUID();
  const result = await pool.query(
    `INSERT INTO comments
       (id, game_id, author_user_id, playthrough_id, content, visibility,
        is_spoiler, spoiler_context)
     SELECT $1, $2, $3, $4, $5, $6, $7, $8
     WHERE EXISTS (SELECT 1 FROM games WHERE id = $2)
       AND (
         $4::uuid IS NULL
         OR EXISTS (
           SELECT 1 FROM playthroughs p
           JOIN user_games ug ON ug.id = p.user_game_id
           WHERE p.id = $4 AND p.user_id = $3 AND ug.game_id = $2
         )
       )
     RETURNING id, game_id AS "gameId", content, visibility,
               is_spoiler AS "isSpoiler", spoiler_context AS "spoilerContext",
               created_at AS "createdAt"`,
    [
      id,
      input.gameId,
      authorId,
      input.playthroughId ?? null,
      input.content.trim(),
      input.visibility ?? 'public',
      input.isSpoiler,
      input.isSpoiler ? input.spoilerContext?.trim() || null : null,
    ],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'The game or playthrough was not found.', 'GAME_NOT_FOUND');
  }
  return result.rows[0];
}

export async function updateComment(
  authorId: string,
  commentId: string,
  input: CommentPatch,
): Promise<void> {
  const result = await pool.query(
    `UPDATE comments SET
       content = CASE WHEN $3 THEN $4 ELSE content END,
       visibility = CASE WHEN $5 THEN $6 ELSE visibility END,
       is_spoiler = CASE WHEN $7 THEN $8 ELSE is_spoiler END,
       spoiler_context = CASE
         WHEN $9 THEN $10
         WHEN $11 THEN NULL
         ELSE spoiler_context
       END,
       updated_at = now()
     WHERE id = $1 AND author_user_id = $2`,
    [
      commentId,
      authorId,
      input.content !== undefined,
      input.content?.trim() ?? null,
      input.visibility !== undefined,
      input.visibility ?? null,
      input.isSpoiler !== undefined,
      input.isSpoiler ?? null,
      input.spoilerContext !== undefined,
      input.isSpoiler === false ? null : input.spoilerContext?.trim() || null,
      input.isSpoiler === false,
    ],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The comment was not found.', 'COMMENT_NOT_FOUND');
  }
}

export async function deleteComment(
  authorId: string,
  commentId: string,
): Promise<void> {
  const result = await pool.query(
    'DELETE FROM comments WHERE id = $1 AND author_user_id = $2',
    [commentId, authorId],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The comment was not found.', 'COMMENT_NOT_FOUND');
  }
}
