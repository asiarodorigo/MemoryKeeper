import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool } from '../database/pool.js';
import { withTransaction } from '../database/transaction.js';
import { HttpError } from '../middleware/errors.js';

export type LibraryStatus =
  | 'not_started'
  | 'in_progress'
  | 'completed'
  | 'on_hold'
  | 'dropped';

export interface AddLibraryGameInput {
  title: string;
  slug?: string;
  developer?: string;
  releaseYear?: number;
  genres?: string[];
  platform?: string;
  status?: LibraryStatus;
  dominantColor?: string;
  secondaryColor?: string;
  coverTheme?: string;
  customCoverUrl?: string;
  synopsis?: string;
  initialPlaythroughName?: string;
  whereILeftOff?: string;
}

interface LibraryRow {
  game: Record<string, unknown>;
}

function makeSlug(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function addActivity(
  client: PoolClient,
  input: {
    userId: string;
    userGameId: string;
    gameTitle: string;
    playthroughId?: string;
    type: 'session' | 'event' | 'manual_note' | 'external_sync';
    title: string;
    detail?: string;
    sourceLabel?: string;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO activity_events
       (id, user_id, user_game_id, playthrough_id, type, title, detail, source_label)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      randomUUID(),
      input.userId,
      input.userGameId,
      input.playthroughId ?? null,
      input.type,
      input.title,
      input.detail ?? '',
      input.sourceLabel ?? null,
    ],
  );
}

const LIBRARY_SELECT = `
  SELECT jsonb_build_object(
    'id', g.id,
    'slug', g.slug,
    'title', g.title,
    'developer', g.developer,
    'releaseYear', g.release_year,
    'genres', g.genres,
    'platform', ug.platform,
    'status', ug.status,
    'dominantColor', g.dominant_color,
    'secondaryColor', g.secondary_color,
    'coverTheme', g.cover_theme,
    'customCoverUrl', g.custom_cover_url,
    'synopsis', g.synopsis,
    'activePlaythroughId', ug.active_playthrough_id,
    'lastUpdatedAt', ug.updated_at,
    'playthroughs', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'gameId', g.id,
          'name', p.name,
          'buildOrStyle', p.build_or_style,
          'startedAt', p.started_at,
          'updatedAt', p.updated_at,
          'hoursPlayed', p.hours_played,
          'whereILeftOff', p.where_left_off,
          'nextGoal', p.next_goal,
          'isCompleted', p.is_completed,
          'entries', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'id', e.id,
                'playthroughId', e.playthrough_id,
                'gameId', g.id,
                'category', e.category,
                'title', e.title,
                'content', e.content,
                'locationOrCharacter', e.location_or_character,
                'screenshotSceneId', e.screenshot_scene_id,
                'screenshotCaption', e.screenshot_caption,
                'createdAt', e.created_at,
                'isPinned', e.is_pinned,
                'visibility', e.visibility
              ) ORDER BY e.created_at DESC
            )
            FROM diary_entries e
            WHERE e.playthrough_id = p.id AND e.user_id = ug.user_id
          ), '[]'::jsonb)
        ) ORDER BY p.started_at
      )
      FROM playthroughs p
      WHERE p.user_game_id = ug.id AND p.user_id = ug.user_id
    ), '[]'::jsonb)
  ) AS game
  FROM user_games ug
  JOIN games g ON g.id = ug.game_id
`;

export async function getLibrary(userId: string): Promise<Record<string, unknown>[]> {
  const result = await pool.query<LibraryRow>(
    `${LIBRARY_SELECT} WHERE ug.user_id = $1 ORDER BY ug.updated_at DESC`,
    [userId],
  );
  return result.rows.map((row) => row.game);
}

export async function addGameToLibrary(
  userId: string,
  input: AddLibraryGameInput,
): Promise<Record<string, unknown>> {
  const gameId = randomUUID();
  const userGameId = randomUUID();
  const playthroughId = randomUUID();
  const slug = input.slug?.trim().toLowerCase() || makeSlug(input.title);
  if (!slug) {
    throw new HttpError(400, 'A valid game title is required.', 'VALIDATION_ERROR');
  }

  await withTransaction(async (client) => {
    let gameResult = await client.query<{ id: string; title: string; developer: string }>(
      `INSERT INTO games
         (id, slug, title, developer, release_year, genres, synopsis,
          dominant_color, secondary_color, cover_theme, custom_cover_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (slug) DO NOTHING
       RETURNING id, title, developer`,
      [
        gameId,
        slug,
        input.title.trim(),
        input.developer?.trim() ?? '',
        input.releaseYear ?? null,
        input.genres ?? [],
        input.synopsis ?? '',
        input.dominantColor ?? '#7c6af2',
        input.secondaryColor ?? '#d4a359',
        input.coverTheme ?? 'custom-archive',
        input.customCoverUrl ?? null,
      ],
    );

    if (gameResult.rowCount === 0) {
      gameResult = await client.query(
        `SELECT id, title, developer FROM games WHERE slug = $1`,
        [slug],
      );
      if (
        !gameResult.rows[0] ||
        gameResult.rows[0].title.toLowerCase() !== input.title.trim().toLowerCase()
      ) {
        throw new HttpError(409, 'This game title conflicts with the catalog.', 'GAME_CONFLICT');
      }
    }

    const game = gameResult.rows[0];
    const userGame = await client.query<{ id: string }>(
      `INSERT INTO user_games (id, user_id, game_id, status, platform)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, game_id) DO NOTHING
       RETURNING id`,
      [userGameId, userId, game.id, input.status ?? 'not_started', input.platform ?? 'PC'],
    );
    if (userGame.rowCount === 0) {
      throw new HttpError(409, 'This game is already in your library.', 'GAME_ALREADY_ADDED');
    }

    await client.query(
      `INSERT INTO playthroughs
         (id, user_game_id, user_id, name, platform, where_left_off)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        playthroughId,
        userGameId,
        userId,
        input.initialPlaythroughName?.trim() || 'Prima Partita',
        input.platform ?? 'PC',
        input.whereILeftOff?.trim() ?? '',
      ],
    );
    await client.query(
      `UPDATE user_games SET active_playthrough_id = $1, updated_at = now()
       WHERE id = $2 AND user_id = $3`,
      [playthroughId, userGameId, userId],
    );
    await addActivity(client, {
      userId,
      userGameId,
      gameTitle: game.title,
      playthroughId,
      type: 'event',
      title: `Added "${game.title}" to library`,
      sourceLabel: 'Personal library',
    });
  });

  const library = await getLibrary(userId);
  const addedGame = library.find((game) => game.id === gameId);
  if (!addedGame) {
    const result = await getLibrary(userId);
    const existing = result.find((game) => game.slug === slug);
    if (existing) return existing;
    throw new Error('The game was added but could not be loaded from the library.');
  }
  return addedGame;
}

export async function updateGameStatus(
  userId: string,
  gameId: string,
  status: LibraryStatus,
): Promise<void> {
  await withTransaction(async (client) => {
    const result = await client.query<{ id: string; title: string }>(
      `UPDATE user_games ug SET status = $1, updated_at = now()
       FROM games g
       WHERE ug.user_id = $2 AND ug.game_id = $3 AND g.id = ug.game_id
       RETURNING ug.id, g.title`,
      [status, userId, gameId],
    );
    const row = result.rows[0];
    if (!row) {
      throw new HttpError(404, 'The game was not found in your library.', 'GAME_NOT_FOUND');
    }
    await addActivity(client, {
      userId,
      userGameId: row.id,
      gameTitle: row.title,
      type: 'event',
      title: `Library status changed to ${status}`,
      sourceLabel: 'Library status',
    });
  });
}

export async function removeGameFromLibrary(
  userId: string,
  gameId: string,
): Promise<void> {
  const result = await pool.query(
    `DELETE FROM user_games WHERE user_id = $1 AND game_id = $2`,
    [userId, gameId],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The game was not found in your library.', 'GAME_NOT_FOUND');
  }
}

export async function selectActivePlaythrough(
  userId: string,
  gameId: string,
  playthroughId: string,
): Promise<void> {
  const result = await pool.query(
    `UPDATE user_games ug
     SET active_playthrough_id = $1, updated_at = now()
     WHERE ug.user_id = $2 AND ug.game_id = $3
       AND EXISTS (
         SELECT 1 FROM playthroughs p
         WHERE p.id = $1 AND p.user_id = ug.user_id AND p.user_game_id = ug.id
       )`,
    [playthroughId, userId, gameId],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The game or playthrough was not found.', 'PLAYTHROUGH_NOT_FOUND');
  }
}

export async function createPlaythrough(
  userId: string,
  gameId: string,
  name: string,
  platform: string,
  whereLeftOff: string,
): Promise<string> {
  const id = randomUUID();
  await withTransaction(async (client) => {
    const userGame = await client.query<{ id: string; title: string }>(
      `SELECT ug.id, g.title FROM user_games ug
       JOIN games g ON g.id = ug.game_id
       WHERE ug.user_id = $1 AND ug.game_id = $2`,
      [userId, gameId],
    );
    if (!userGame.rows[0]) {
      throw new HttpError(404, 'The game was not found in your library.', 'GAME_NOT_FOUND');
    }

    await client.query(
      `INSERT INTO playthroughs
         (id, user_game_id, user_id, name, platform, where_left_off)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, userGame.rows[0].id, userId, name, platform, whereLeftOff],
    );
    await client.query(
      `UPDATE user_games SET active_playthrough_id = $1, updated_at = now()
       WHERE id = $2 AND user_id = $3`,
      [id, userGame.rows[0].id, userId],
    );
    await addActivity(client, {
      userId,
      userGameId: userGame.rows[0].id,
      gameTitle: userGame.rows[0].title,
      playthroughId: id,
      type: 'session',
      title: `Started playthrough: "${name}"`,
      sourceLabel: 'Playthrough management',
    });
  });
  return id;
}

export async function updatePlaythrough(
  userId: string,
  playthroughId: string,
  input: {
    whereLeftOff?: string;
    nextGoal?: string | null;
    hoursPlayed?: number;
    isCompleted?: boolean;
    name?: string;
    platform?: string;
  },
): Promise<void> {
  const result = await pool.query(
    `UPDATE playthroughs SET
       where_left_off = CASE WHEN $2 THEN $3 ELSE where_left_off END,
       next_goal = CASE WHEN $4 THEN $5 ELSE next_goal END,
       hours_played = CASE WHEN $6 THEN $7 ELSE hours_played END,
       is_completed = CASE WHEN $8 THEN $9 ELSE is_completed END,
       name = CASE WHEN $10 THEN $11 ELSE name END,
       platform = CASE WHEN $12 THEN $13 ELSE platform END,
       updated_at = now()
     WHERE id = $1 AND user_id = $14`,
    [
      playthroughId,
      input.whereLeftOff !== undefined,
      input.whereLeftOff ?? null,
      input.nextGoal !== undefined,
      input.nextGoal ?? null,
      input.hoursPlayed !== undefined,
      input.hoursPlayed ?? null,
      input.isCompleted !== undefined,
      input.isCompleted ?? null,
      input.name !== undefined,
      input.name ?? null,
      input.platform !== undefined,
      input.platform ?? null,
      userId,
    ],
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'The playthrough was not found.', 'PLAYTHROUGH_NOT_FOUND');
  }
}

export async function listActivity(userId: string): Promise<Record<string, unknown>[]> {
  const result = await pool.query(
    `SELECT
       a.id, a.user_game_id AS "userGameId", g.id AS "gameId",
       g.title AS "gameTitle", g.cover_theme AS "gameCoverTheme",
       g.custom_cover_url AS "gameCustomCoverUrl",
       p.name AS "playthroughName", a.type, a.title, a.detail,
       a.source_label AS "sourceLabel", a.occurred_at AS "timestamp"
     FROM activity_events a
     LEFT JOIN user_games ug ON ug.id = a.user_game_id AND ug.user_id = a.user_id
     LEFT JOIN games g ON g.id = ug.game_id
     LEFT JOIN playthroughs p
       ON p.id = a.playthrough_id AND p.user_id = a.user_id
     WHERE a.user_id = $1
     ORDER BY a.occurred_at DESC
     LIMIT 200`,
    [userId],
  );
  return result.rows;
}
