import { randomUUID } from 'node:crypto';
import { pool } from '../database/pool.js';
import { HttpError } from '../middleware/errors.js';
import {
  createSignedDownload,
  createSignedUpload,
  removeStoredObject,
  verifyUploadedObject,
} from './storageService.js';
import type { ContentVisibility } from './diaryService.js';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;

type SupportedImageType = keyof typeof IMAGE_TYPES;

export async function createScreenshotUpload(
  userId: string,
  input: {
    gameId: string;
    playthroughId?: string;
    diaryEntryId?: string;
    contentType: SupportedImageType;
    fileSizeBytes: number;
    caption?: string;
    visibility?: ContentVisibility;
  },
): Promise<Record<string, unknown>> {
  if (input.fileSizeBytes < 1 || input.fileSizeBytes > MAX_FILE_SIZE) {
    throw new HttpError(400, 'The image must be smaller than 10 MB.', 'INVALID_FILE_SIZE');
  }

  const context = await pool.query<{
    user_game_id: string;
  }>(
    `SELECT ug.id AS user_game_id
     FROM user_games ug
     WHERE ug.user_id = $1 AND ug.game_id = $2
       AND (
         $3::uuid IS NULL
         OR EXISTS (
           SELECT 1 FROM playthroughs p
           WHERE p.id = $3 AND p.user_id = $1 AND p.user_game_id = ug.id
         )
       )
       AND (
         $4::uuid IS NULL
         OR EXISTS (
           SELECT 1 FROM diary_entries e
           WHERE e.id = $4 AND e.user_id = $1
             AND e.user_game_id = ug.id
             AND ($3::uuid IS NULL OR e.playthrough_id = $3)
         )
       )`,
    [userId, input.gameId, input.playthroughId ?? null, input.diaryEntryId ?? null],
  );
  if (!context.rows[0]) {
    throw new HttpError(404, 'The game or diary entry was not found.', 'GAME_NOT_FOUND');
  }

  const extension = IMAGE_TYPES[input.contentType];
  const storagePath = `${userId}/${randomUUID()}.${extension}`;
  const upload = await createSignedUpload(storagePath);
  const id = randomUUID();
  await pool.query(
    `INSERT INTO screenshots
       (id, user_id, user_game_id, playthrough_id, diary_entry_id,
        storage_path, caption, visibility, content_type, file_size_bytes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      id,
      userId,
      context.rows[0].user_game_id,
      input.playthroughId ?? null,
      input.diaryEntryId ?? null,
      storagePath,
      input.caption?.trim() ?? '',
      input.visibility ?? 'private',
      input.contentType,
      input.fileSizeBytes,
    ],
  );
  return {
    id,
    uploadUrl: upload.signedUrl,
    uploadToken: upload.token,
    storagePath,
  };
}

export async function completeScreenshotUpload(
  userId: string,
  screenshotId: string,
): Promise<void> {
  const result = await pool.query<{
    storage_path: string;
    content_type: string;
    file_size_bytes: string;
  }>(
    `SELECT storage_path, content_type, file_size_bytes
     FROM screenshots
     WHERE id = $1 AND user_id = $2 AND upload_complete = false`,
    [screenshotId, userId],
  );
  const screenshot = result.rows[0];
  if (!screenshot) {
    throw new HttpError(404, 'The pending screenshot was not found.', 'SCREENSHOT_NOT_FOUND');
  }
  const verified = await verifyUploadedObject(
    screenshot.storage_path,
    Number(screenshot.file_size_bytes),
    screenshot.content_type,
  );
  if (!verified) {
    throw new HttpError(409, 'The uploaded file could not be verified.', 'UPLOAD_NOT_VERIFIED');
  }
  await pool.query(
    `UPDATE screenshots SET upload_complete = true
     WHERE id = $1 AND user_id = $2`,
    [screenshotId, userId],
  );
}

export async function listScreenshots(
  viewerId: string,
  gameId?: string,
): Promise<Record<string, unknown>[]> {
  const result = await pool.query<{
    id: string;
    game_id: string;
    playthrough_id: string | null;
    diary_entry_id: string | null;
    storage_path: string;
    caption: string;
    visibility: ContentVisibility;
    created_at: Date;
    author_user_id: string;
    effective_visibility: ContentVisibility;
  }>(
    `SELECT s.id, g.id AS game_id, s.playthrough_id, s.diary_entry_id,
            s.storage_path, s.caption, s.visibility, s.created_at,
            s.user_id AS author_user_id,
            CASE
              WHEN e.visibility = 'private' OR s.visibility = 'private' THEN 'private'
              WHEN e.visibility = 'friends' OR s.visibility = 'friends' THEN 'friends'
              ELSE 'public'
            END AS effective_visibility
     FROM screenshots s
     JOIN user_games ug ON ug.id = s.user_game_id
     JOIN games g ON g.id = ug.game_id
     LEFT JOIN diary_entries e ON e.id = s.diary_entry_id
     WHERE s.upload_complete = true
       AND ($2::uuid IS NULL OR g.id = $2)
       AND (
         s.user_id = $1
         OR (
           CASE
             WHEN e.visibility = 'private' OR s.visibility = 'private' THEN 'private'
             WHEN e.visibility = 'friends' OR s.visibility = 'friends' THEN 'friends'
             ELSE 'public'
           END = 'public'
         )
         OR (
           CASE
             WHEN e.visibility = 'private' OR s.visibility = 'private' THEN 'private'
             WHEN e.visibility = 'friends' OR s.visibility = 'friends' THEN 'friends'
             ELSE 'public'
           END = 'friends'
           AND EXISTS (
             SELECT 1 FROM friends f
             WHERE f.status = 'accepted'
               AND (
                 (f.user_low = s.user_id AND f.user_high = $1)
                 OR (f.user_high = s.user_id AND f.user_low = $1)
               )
           )
         )
       )
     ORDER BY s.created_at DESC
     LIMIT 100`,
    [viewerId, gameId ?? null],
  );

  return Promise.all(
    result.rows.map(async (row) => ({
      id: row.id,
      gameId: row.game_id,
      playthroughId: row.playthrough_id,
      diaryEntryId: row.diary_entry_id,
      caption: row.caption,
      visibility: row.effective_visibility,
      createdAt: row.created_at.toISOString(),
      url: await createSignedDownload(row.storage_path),
    })),
  );
}

export async function deleteScreenshot(
  userId: string,
  screenshotId: string,
): Promise<void> {
  const result = await pool.query<{ storage_path: string }>(
    'SELECT storage_path FROM screenshots WHERE id = $1 AND user_id = $2',
    [screenshotId, userId],
  );
  const screenshot = result.rows[0];
  if (!screenshot) {
    throw new HttpError(404, 'The screenshot was not found.', 'SCREENSHOT_NOT_FOUND');
  }
  await removeStoredObject(screenshot.storage_path);
  await pool.query('DELETE FROM screenshots WHERE id = $1 AND user_id = $2', [
    screenshotId,
    userId,
  ]);
}
