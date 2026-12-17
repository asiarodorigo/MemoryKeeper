import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { withTransaction } from '../database/transaction.js';
import { HttpError } from '../middleware/errors.js';

const gameStatus = z.enum([
  'not_started',
  'in_progress',
  'completed',
  'on_hold',
  'dropped',
]);
const diaryCategory = z.enum(['note', 'event', 'reminder', 'lore', 'screenshot']);
const activityType = z.enum(['session', 'event', 'manual_note', 'external_sync']);

const diaryEntrySchema = z.object({
  id: z.string().min(1).max(200),
  category: diaryCategory,
  title: z.string().max(200).optional(),
  content: z.string().max(10000),
  locationOrCharacter: z.string().max(200).optional(),
  screenshotSceneId: z.string().max(100).optional(),
  customScreenshotUrl: z.string().max(5000000).optional(),
  screenshotCaption: z.string().max(500).optional(),
  createdAt: z.string().datetime({ offset: true }),
  isPinned: z.boolean().optional(),
});

const playthroughSchema = z.object({
  id: z.string().min(1).max(200),
  name: z.string().min(1).max(100),
  buildOrStyle: z.string().max(200).optional(),
  startedAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  hoursPlayed: z.number().min(0).max(100000),
  whereILeftOff: z.string().max(4000),
  nextGoal: z.string().max(1000).optional(),
  isCompleted: z.boolean(),
  entries: z.array(diaryEntrySchema).max(1000),
});

const gameSchema = z.object({
  id: z.string().min(1).max(200),
  slug: z.string().max(220),
  title: z.string().min(1).max(200),
  developer: z.string().max(200),
  releaseYear: z.number().int().min(1950).max(2200),
  genres: z.array(z.string().max(40)).max(20),
  platform: z.string().max(100),
  status: gameStatus,
  dominantColor: z.string().max(32),
  secondaryColor: z.string().max(32),
  coverTheme: z.enum([
    'elden-ring',
    'hollow-knight',
    'baldurs-gate-3',
    'disco-elysium',
    'cyberpunk-2077',
    'hades',
    'zelda-totk',
    'custom-archive',
  ]),
  customCoverUrl: z.string().max(5000000).optional(),
  synopsis: z.string().max(4000),
  playthroughs: z.array(playthroughSchema).max(100),
  activePlaythroughId: z.string().max(200).optional(),
  lastUpdatedAt: z.string().datetime({ offset: true }),
});

const commentSchema = z.object({
  id: z.string().min(1).max(200),
  gameId: z.string().min(1).max(200),
  content: z.string().min(1).max(10000),
  isSpoiler: z.boolean(),
  spoilerContext: z.string().max(200).optional(),
  createdAt: z.string().datetime({ offset: true }),
  isUserAuthored: z.boolean().optional(),
});

const activitySchema = z.object({
  id: z.string().min(1).max(200),
  gameId: z.string().min(1).max(200),
  playthroughName: z.string().max(100).optional(),
  type: activityType,
  title: z.string().max(300),
  detail: z.string().max(4000),
  sourceLabel: z.string().max(100).optional(),
  timestamp: z.string().datetime({ offset: true }),
});

const archiveSchema = z.object({
  version: z.number().int().nonnegative(),
  games: z.array(gameSchema).max(500),
  activities: z.array(activitySchema).max(5000).optional().default([]),
  communityComments: z.array(commentSchema).max(5000).optional().default([]),
  profile: z
    .object({
      displayName: z.string().trim().min(1).max(80),
      nickname: z.string().min(3).max(24).regex(/^@?[a-zA-Z0-9_]+$/),
      bio: z.string().max(1000),
      favoriteGenre: z.string().max(100),
      primaryPlatform: z.string().max(100),
      avatarAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    })
    .optional(),
})
  .superRefine((archive, context) => {
    const gameIds = new Set<string>();
    for (const [gameIndex, game] of archive.games.entries()) {
      if (gameIds.has(game.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['games', gameIndex, 'id'],
          message: 'Game identifiers must be unique.',
        });
      }
      gameIds.add(game.id);

      const playthroughIds = new Set<string>();
      for (const [playthroughIndex, playthrough] of game.playthroughs.entries()) {
        if (playthroughIds.has(playthrough.id)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['games', gameIndex, 'playthroughs', playthroughIndex, 'id'],
            message: 'Playthrough identifiers must be unique within a game.',
          });
        }
        playthroughIds.add(playthrough.id);
      }
      if (
        game.activePlaythroughId &&
        !playthroughIds.has(game.activePlaythroughId)
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['games', gameIndex, 'activePlaythroughId'],
          message: 'The active playthrough must belong to its game.',
        });
      }
    }

    for (const [commentIndex, comment] of archive.communityComments.entries()) {
      if (!gameIds.has(comment.gameId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['communityComments', commentIndex, 'gameId'],
          message: 'A comment must refer to a game in the archive.',
        });
      }
    }
    for (const [activityIndex, activity] of archive.activities.entries()) {
      if (!gameIds.has(activity.gameId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['activities', activityIndex, 'gameId'],
          message: 'An activity must refer to a game in the archive.',
        });
      }
    }
  });

type LocalArchive = z.infer<typeof archiveSchema>;

function isHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function catalogSlug(game: LocalArchive['games'][number]): string {
  const slug = game.slug
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || `game-${randomUUID()}`;
}

export async function importLocalArchive(
  userId: string,
  body: unknown,
): Promise<{ imported: boolean; summary: Record<string, unknown> }> {
  const parsed = archiveSchema.safeParse(body);
  if (!parsed.success) {
    throw new HttpError(400, 'The local archive has an unsupported format.', 'INVALID_ARCHIVE');
  }
  const archive = parsed.data;
  const sourceHash = createHash('sha256')
    .update(JSON.stringify(archive))
    .digest('hex');
  const counts = {
    games: 0,
    playthroughs: 0,
    diaryEntries: 0,
    comments: 0,
    activities: 0,
    skippedDemoComments: 0,
    customScreenshotLinksNotCopied: 0,
  };
  const result = await withTransaction(async (client) => {
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
    const existing = await client.query<{ source_hash: string; result: Record<string, unknown> }>(
      'SELECT source_hash, result FROM archive_imports WHERE user_id = $1',
      [userId],
    );
    if (existing.rows[0]) {
      if (existing.rows[0].source_hash === sourceHash) {
        return { imported: false, summary: existing.rows[0].result };
      }
      throw new HttpError(
        409,
        'A local archive has already been imported for this account.',
        'ARCHIVE_ALREADY_IMPORTED',
      );
    }

    const gameIds = new Map<string, string>();
    const userGameIds = new Map<string, string>();
    const playthroughIds = new Map<string, Map<string, string>>();

    for (const localGame of archive.games) {
      const baseSlug = catalogSlug(localGame);
      let candidateSlug = baseSlug;
      let gameId = randomUUID();
      let catalog = await client.query<{ id: string; title: string }>(
        `INSERT INTO games
           (id, slug, title, developer, release_year, genres, synopsis,
            dominant_color, secondary_color, cover_theme, custom_cover_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (slug) DO NOTHING
         RETURNING id, title`,
        [
          gameId,
          candidateSlug,
          localGame.title,
          localGame.developer,
          localGame.releaseYear,
          localGame.genres,
          localGame.synopsis,
          localGame.dominantColor,
          localGame.secondaryColor,
          localGame.coverTheme,
          isHttpUrl(localGame.customCoverUrl) ? localGame.customCoverUrl : null,
        ],
      );

      if (!catalog.rows[0]) {
        catalog = await client.query(
          'SELECT id, title FROM games WHERE slug = $1',
          [candidateSlug],
        );
        if (catalog.rows[0]?.title.toLowerCase() !== localGame.title.toLowerCase()) {
          candidateSlug = `${baseSlug}-${randomUUID().slice(0, 8)}`;
          gameId = randomUUID();
          catalog = await client.query(
            `INSERT INTO games
               (id, slug, title, developer, release_year, genres, synopsis,
                dominant_color, secondary_color, cover_theme, custom_cover_url)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             RETURNING id, title`,
            [
              gameId,
              candidateSlug,
              localGame.title,
              localGame.developer,
              localGame.releaseYear,
              localGame.genres,
              localGame.synopsis,
              localGame.dominantColor,
              localGame.secondaryColor,
              localGame.coverTheme,
              isHttpUrl(localGame.customCoverUrl) ? localGame.customCoverUrl : null,
            ],
          );
        }
      }

      const catalogGameId = catalog.rows[0].id;
      const userGameResult = await client.query<{ id: string }>(
        `INSERT INTO user_games (id, user_id, game_id, status, platform)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id, game_id) DO NOTHING
         RETURNING id`,
        [
          randomUUID(),
          userId,
          catalogGameId,
          localGame.status,
          localGame.platform,
        ],
      );
      const userGameId =
        userGameResult.rows[0]?.id ??
        (
          await client.query<{ id: string }>(
            'SELECT id FROM user_games WHERE user_id = $1 AND game_id = $2',
            [userId, catalogGameId],
          )
        ).rows[0].id;
      gameIds.set(localGame.id, catalogGameId);
      userGameIds.set(localGame.id, userGameId);
      playthroughIds.set(localGame.id, new Map());
      counts.games += 1;

      for (const playthrough of localGame.playthroughs) {
        const playthroughId = randomUUID();
        await client.query(
          `INSERT INTO playthroughs
             (id, user_game_id, user_id, name, build_or_style, platform,
              started_at, updated_at, hours_played, where_left_off,
              next_goal, is_completed)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
          [
            playthroughId,
            userGameId,
            userId,
            playthrough.name,
            playthrough.buildOrStyle ?? null,
            localGame.platform,
            playthrough.startedAt,
            playthrough.updatedAt,
            playthrough.hoursPlayed,
            playthrough.whereILeftOff,
            playthrough.nextGoal ?? null,
            playthrough.isCompleted,
          ],
        );
        playthroughIds.get(localGame.id)!.set(playthrough.id, playthroughId);
        counts.playthroughs += 1;

        for (const entry of playthrough.entries) {
          await client.query(
            `INSERT INTO diary_entries
               (id, user_id, user_game_id, playthrough_id, category, title,
                content, location_or_character, screenshot_scene_id,
                screenshot_caption, is_pinned, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $12)`,
            [
              randomUUID(),
              userId,
              userGameId,
              playthroughId,
              entry.category,
              entry.title ?? null,
              entry.content,
              entry.locationOrCharacter ?? null,
              entry.screenshotSceneId ?? null,
              entry.screenshotCaption ?? null,
              entry.isPinned ?? false,
              entry.createdAt,
            ],
          );
          if (entry.customScreenshotUrl) {
            counts.customScreenshotLinksNotCopied += 1;
          }
          counts.diaryEntries += 1;
        }
      }

      const activePlaythroughId = playthroughIds
        .get(localGame.id)
        ?.get(localGame.activePlaythroughId ?? '');
      if (activePlaythroughId) {
        await client.query(
          `UPDATE user_games SET active_playthrough_id = $1
           WHERE id = $2 AND user_id = $3`,
          [activePlaythroughId, userGameId, userId],
        );
      }
    }

    for (const comment of archive.communityComments) {
      if (!comment.isUserAuthored) {
        counts.skippedDemoComments += 1;
        continue;
      }
      const gameId = gameIds.get(comment.gameId);
      if (!gameId) continue;
      await client.query(
        `INSERT INTO comments
           (id, game_id, author_user_id, content, visibility,
            is_spoiler, spoiler_context, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'public', $5, $6, $7, $7)`,
        [
          randomUUID(),
          gameId,
          userId,
          comment.content,
          comment.isSpoiler,
          comment.isSpoiler ? comment.spoilerContext ?? null : null,
          comment.createdAt,
        ],
      );
      counts.comments += 1;
    }

    for (const activity of archive.activities) {
      const userGameId = userGameIds.get(activity.gameId);
      if (!userGameId) continue;
      const playthroughId = localGamePlaythroughId(
        archive,
        playthroughIds,
        activity.gameId,
        activity.playthroughName,
      );
      await client.query(
        `INSERT INTO activity_events
           (id, user_id, user_game_id, playthrough_id, type, title, detail,
            source_label, occurred_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          randomUUID(),
          userId,
          userGameId,
          playthroughId,
          activity.type,
          activity.title,
          activity.detail,
          activity.sourceLabel ?? null,
          activity.timestamp,
        ],
      );
      counts.activities += 1;
    }

    if (archive.profile) {
      await client.query(
        `UPDATE users SET
           display_name = $2,
           bio = $3,
           favorite_genre = $4,
           primary_platform = $5,
           avatar_accent = $6,
           updated_at = now()
         WHERE id = $1`,
        [
          userId,
          archive.profile.displayName,
          archive.profile.bio,
          archive.profile.favoriteGenre,
          archive.profile.primaryPlatform,
          archive.profile.avatarAccent,
        ],
      );
      const nickname = archive.profile.nickname.replace(/^@?/, '@');
      const nicknameAvailable = await client.query(
        'SELECT 1 FROM users WHERE lower(nickname) = lower($1) AND id <> $2',
        [nickname, userId],
      );
      if (nicknameAvailable.rowCount === 0) {
        await client.query(
          'UPDATE users SET nickname = $2 WHERE id = $1',
          [userId, nickname],
        );
      }
    }

    const summary = {
      ...counts,
      preferencesRemainLocal: true,
      localDataRetained: true,
    };
    await client.query(
      `INSERT INTO archive_imports (id, user_id, source_hash, result)
       VALUES ($1, $2, $3, $4)`,
      [randomUUID(), userId, sourceHash, JSON.stringify(summary)],
    );
    return { imported: true, summary };
  });
  return result;
}

function localGamePlaythroughId(
  archive: LocalArchive,
  playthroughIds: Map<string, Map<string, string>>,
  gameId: string,
  playthroughName?: string,
): string | null {
  if (!playthroughName) return null;
  const localGame = archive.games.find((game) => game.id === gameId);
  const localPlaythrough = localGame?.playthroughs.find(
    (playthrough) => playthrough.name === playthroughName,
  );
  return (
    playthroughIds.get(gameId)?.get(localPlaythrough?.id ?? '') ?? null
  );
}
