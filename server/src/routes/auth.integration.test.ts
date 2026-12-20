import { randomUUID } from 'node:crypto';
import type { Express } from 'express';
import pg from 'pg';
import request from 'supertest';
import type { Agent } from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const testDatabaseUrl = process.env.MEMORYKEEPER_TEST_DATABASE_URL;
const frontendOrigin = 'https://memorykeeper-app.onrender.com';

describe('authentication API', () => {
  let app: Express;
  let pool: typeof import('../database/pool.js').pool;
  const createdUserIds: string[] = [];
  const createdGameIds: string[] = [];

  beforeAll(async () => {
    if (!testDatabaseUrl) {
      throw new Error('MEMORYKEEPER_TEST_DATABASE_URL is required.');
    }

    const parsedUrl = new URL(testDatabaseUrl);
    if (
      !['postgres:', 'postgresql:'].includes(parsedUrl.protocol) ||
      parsedUrl.pathname !== '/memorykeeper_test' ||
      !['localhost', '127.0.0.1', '::1'].includes(parsedUrl.hostname)
    ) {
      throw new Error(
        'Integration tests require the local memorykeeper_test PostgreSQL database.',
      );
    }

    const testClient = new pg.Client({
      connectionString: testDatabaseUrl,
      connectionTimeoutMillis: 5_000,
    });
    let connected = false;
    try {
      await testClient.connect();
      connected = true;
      const result = await testClient.query<{
        database_name: string;
        has_migrations: boolean;
        has_users: boolean;
        has_archive_imports: boolean;
      }>(`
        SELECT
          current_database() AS database_name,
          to_regclass('public.schema_migrations') IS NOT NULL AS has_migrations,
          to_regclass('public.users') IS NOT NULL AS has_users,
          to_regclass('public.archive_imports') IS NOT NULL AS has_archive_imports
      `);
      const database = result.rows[0];
      if (
        database?.database_name !== 'memorykeeper_test' ||
        !database.has_migrations ||
        !database.has_users ||
        !database.has_archive_imports
      ) {
        throw new Error(
          'The test database schema is not ready; run npm run db:migrate:test.',
        );
      }
    } finally {
      if (connected) await testClient.end();
    }

    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.SESSION_SECRET = 'test-only-session-secret-never-used-outside-tests';
    process.env.CORS_ORIGIN = frontendOrigin;
    process.env.SUPABASE_URL = '';
    process.env.SUPABASE_DATABASE_URL = '';
    process.env.SUPABASE_SERVICE_ROLE_KEY = '';

    const [serverModule, databaseModule] = await Promise.all([
      import('../server.js'),
      import('../database/pool.js'),
    ]);
    app = serverModule.app;
    pool = databaseModule.pool;
  });

  afterAll(async () => {
    if (!pool) return;
    try {
      const associatedGames =
        createdUserIds.length > 0
          ? await pool.query<{ game_id: string }>(
              'SELECT DISTINCT game_id FROM user_games WHERE user_id = ANY($1::uuid[])',
              [createdUserIds],
            )
          : { rows: [] };
      const gameIds = [
        ...new Set([
          ...createdGameIds,
          ...associatedGames.rows.map((row) => row.game_id),
        ]),
      ];

      if (createdUserIds.length > 0) {
        await pool.query(
          `DELETE FROM auth_sessions
           WHERE sess->>'userId' = ANY($1::text[])`,
          [createdUserIds],
        );
        await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [
          createdUserIds,
        ]);
      }
      if (gameIds.length > 0) {
        await pool.query(
          `DELETE FROM games AS game
           WHERE game.id = ANY($1::uuid[])
             AND NOT EXISTS (
               SELECT 1 FROM user_games
               WHERE user_games.game_id = game.id
             )`,
          [gameIds],
        );
      }
    } finally {
      await pool.end();
    }
  });

  async function getCsrfToken(agent: Agent): Promise<string> {
    const response = await agent.get('/api/auth/csrf').expect(200);
    return response.body.data.csrfToken as string;
  }

  async function registerAccount(agent: Agent, displayName: string) {
    const email = `${randomUUID()}@example.test`;
    const token = await getCsrfToken(agent);
    const response = await agent
      .post('/api/auth/register')
      .set('x-csrf-token', token)
      .send({ email, password: 'a-long-test-password', displayName })
      .expect(201);
    const user = response.body.data.user as {
      id: string;
      email: string;
      nickname: string;
    };
    createdUserIds.push(user.id);
    return user;
  }

  it('reports the API and database as healthy', async () => {
    await request(app)
      .get('/api/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.status).toBe('ok');
        expect(body.data.database).toBe('ok');
      });
  });

  it('requires a CSRF token before accepting account creation', async () => {
    const agent = request.agent(app);
    await agent
      .post('/api/auth/register')
      .send({
        email: `${randomUUID()}@example.test`,
        password: 'a-long-test-password',
        displayName: 'Test Player',
      })
      .expect(403);
  });

  it('allows credentialed preflight requests from the deployed frontend', async () => {
    await request(app)
      .options('/api/auth/register')
      .set('Origin', frontendOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,x-csrf-token')
      .expect(204)
      .expect('Access-Control-Allow-Origin', frontendOrigin)
      .expect('Access-Control-Allow-Credentials', 'true');
  });

  it('registers, verifies, logs in, and logs out using an HttpOnly session cookie', async () => {
    const email = `${randomUUID()}@example.test`;
    const password = 'a-long-test-password';
    const agent = request.agent(app);
    const csrfResponse = await agent
      .get('/api/auth/csrf')
      .set('Origin', frontendOrigin)
      .expect(200)
      .expect('Access-Control-Allow-Origin', frontendOrigin)
      .expect('Access-Control-Allow-Credentials', 'true');
    const registrationCsrf = csrfResponse.body.data.csrfToken as string;
    const registration = await agent
      .post('/api/auth/register')
      .set('Origin', frontendOrigin)
      .set('x-csrf-token', registrationCsrf)
      .send({ email, password, displayName: 'Test Player' })
      .expect(201);

    const user = registration.body.data.user as { id: string; email: string };
    createdUserIds.push(user.id);
    expect(user.email).toBe(email);
    expect(registration.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(registration.body.data.user.password_hash).toBeUndefined();
    await agent
      .get('/api/auth/session')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.authenticated).toBe(true);
        expect(body.data.user.id).toBe(user.id);
      });

    const logoutCsrf = await getCsrfToken(agent);
    await agent
      .post('/api/auth/logout')
      .set('x-csrf-token', logoutCsrf)
      .expect(204);
    await agent
      .get('/api/auth/session')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.authenticated).toBe(false);
      });

    const loginCsrf = await getCsrfToken(agent);
    const login = await agent
      .post('/api/auth/login')
      .set('x-csrf-token', loginCsrf)
      .send({ email: email.toUpperCase(), password })
      .expect(200);
    expect(login.body.data.user.id).toBe(user.id);

    const invalidLoginCsrf = await getCsrfToken(agent);
    await agent
      .post('/api/auth/login')
      .set('x-csrf-token', invalidLoginCsrf)
      .send({ email, password: 'wrong-password' })
      .expect(401);
  });

  it('isolates library data and enforces private and friends-only diary visibility', async () => {
    const owner = request.agent(app);
    const otherPlayer = request.agent(app);
    const ownerProfile = await registerAccount(owner, 'Archive Owner');
    await registerAccount(otherPlayer, 'Another Player');

    const ownerGameToken = await getCsrfToken(owner);
    const ownerGameResponse = await owner
      .post('/api/library')
      .set('x-csrf-token', ownerGameToken)
      .send({
        title: `Privacy Test ${randomUUID()}`,
        developer: 'Test Studio',
        platform: 'PC',
        initialPlaythroughName: 'First run',
      })
      .expect(201);
    const game = ownerGameResponse.body.data.game as {
      id: string;
      slug: string;
      title: string;
      playthroughs: Array<{ id: string }>;
    };
    createdGameIds.push(game.id);

    const otherGameToken = await getCsrfToken(otherPlayer);
    await otherPlayer
      .post('/api/library')
      .set('x-csrf-token', otherGameToken)
      .send({ title: game.title, slug: game.slug, platform: 'PC' })
      .expect(201);

    const ownerEntryToken = await getCsrfToken(owner);
    const entryResponse = await owner
      .post(`/api/playthroughs/${game.playthroughs[0].id}/diary`)
      .set('x-csrf-token', ownerEntryToken)
      .send({ content: 'Private progress note' })
      .expect(201);
    const entryId = entryResponse.body.data.entry.id as string;

    await otherPlayer
      .get(`/api/diary/shared?gameId=${game.id}`)
      .expect(200)
      .expect(({ body }) => expect(body.data.entries).toHaveLength(0));

    const updateToken = await getCsrfToken(owner);
    await owner
      .patch(`/api/diary/${entryId}`)
      .set('x-csrf-token', updateToken)
      .send({ visibility: 'friends' })
      .expect(204);

    await otherPlayer
      .get(`/api/diary/shared?gameId=${game.id}`)
      .expect(200)
      .expect(({ body }) => expect(body.data.entries).toHaveLength(0));

    const friendRequestToken = await getCsrfToken(otherPlayer);
    await otherPlayer
      .post('/api/friends')
      .set('x-csrf-token', friendRequestToken)
      .send({ nickname: ownerProfile.nickname })
      .expect(201);

    const acceptToken = await getCsrfToken(owner);
    await owner
      .patch(`/api/friends/${(await otherPlayer.get('/api/auth/session')).body.data.user.id}`)
      .set('x-csrf-token', acceptToken)
      .send({})
      .expect(204);

    await otherPlayer
      .get(`/api/diary/shared?gameId=${game.id}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.entries).toHaveLength(1);
        expect(body.data.entries[0].content).toBe('Private progress note');
      });

    const ownerLibraries = await owner.get('/api/library').expect(200);
    const otherLibraries = await otherPlayer.get('/api/library').expect(200);
    expect(ownerLibraries.body.data.games).toHaveLength(1);
    expect(otherLibraries.body.data.games).toHaveLength(1);
  });

  it('filters comments by visibility and prevents edits by other users', async () => {
    const author = request.agent(app);
    const viewer = request.agent(app);
    await registerAccount(author, 'Comment Author');
    await registerAccount(viewer, 'Comment Viewer');

    const gameToken = await getCsrfToken(author);
    const gameResponse = await author
      .post('/api/library')
      .set('x-csrf-token', gameToken)
      .send({ title: `Comment Test ${randomUUID()}` })
      .expect(201);
    const game = gameResponse.body.data.game as { id: string; title: string };
    createdGameIds.push(game.id);

    const addPrivateToken = await getCsrfToken(author);
    const privateComment = await author
      .post('/api/comments')
      .set('x-csrf-token', addPrivateToken)
      .send({
        gameId: game.id,
        content: 'Private comment',
        visibility: 'private',
        isSpoiler: true,
        spoilerContext: 'Finale',
      })
      .expect(201);

    const addPublicToken = await getCsrfToken(author);
    const publicComment = await author
      .post('/api/comments')
      .set('x-csrf-token', addPublicToken)
      .send({ gameId: game.id, content: 'Public comment', isSpoiler: false })
      .expect(201);

    const visibleComments = await viewer
      .get(`/api/comments?gameId=${game.id}`)
      .expect(200);
    expect(visibleComments.body.data.comments).toHaveLength(1);
    expect(visibleComments.body.data.comments[0].content).toBe('Public comment');

    const editToken = await getCsrfToken(viewer);
    await viewer
      .patch(`/api/comments/${publicComment.body.data.comment.id}`)
      .set('x-csrf-token', editToken)
      .send({ content: 'Changed by another user' })
      .expect(404);

    const ownerComments = await author
      .get(`/api/comments?gameId=${game.id}`)
      .expect(200);
    expect(ownerComments.body.data.comments).toHaveLength(2);
    expect(privateComment.body.data.comment.isSpoiler).toBe(true);
    expect(privateComment.body.data.comment.spoilerContext).toBe('Finale');
  });

  it('reports unavailable screenshot storage instead of silently falling back', async () => {
    const owner = request.agent(app);
    await registerAccount(owner, 'Screenshot Owner');
    const gameToken = await getCsrfToken(owner);
    const gameResponse = await owner
      .post('/api/library')
      .set('x-csrf-token', gameToken)
      .send({ title: `Storage Test ${randomUUID()}` })
      .expect(201);
    const game = gameResponse.body.data.game as { id: string };
    createdGameIds.push(game.id);

    const uploadToken = await getCsrfToken(owner);
    await owner
      .post('/api/screenshots/upload-url')
      .set('x-csrf-token', uploadToken)
      .send({
        gameId: game.id,
        contentType: 'image/png',
        fileSizeBytes: 1200,
      })
      .expect(503)
      .expect(({ body }) => {
        expect(body.error.code).toBe('STORAGE_NOT_CONFIGURED');
      });
  });

  it('imports a local archive once and preserves its data on retries', async () => {
    const owner = request.agent(app);
    await registerAccount(owner, 'Import Owner');
    const now = new Date().toISOString();
    const archive = {
      version: 1,
      games: [
        {
          id: 'legacy-game-1',
          slug: `legacy-game-${randomUUID()}`,
          title: `Imported Game ${randomUUID()}`,
          developer: 'Test Studio',
          releaseYear: 2020,
          genres: ['Adventure'],
          platform: 'PC',
          status: 'in_progress',
          dominantColor: '#112233',
          secondaryColor: '#445566',
          coverTheme: 'custom-archive',
          synopsis: 'Imported test title',
          lastUpdatedAt: now,
          activePlaythroughId: 'legacy-playthrough-1',
          playthroughs: [
            {
              id: 'legacy-playthrough-1',
              name: 'Imported run',
              startedAt: now,
              updatedAt: now,
              hoursPlayed: 3,
              whereILeftOff: 'At the old checkpoint',
              isCompleted: false,
              entries: [
                {
                  id: 'legacy-entry-1',
                  category: 'screenshot',
                  content: 'Imported memory',
                  screenshotSceneId: 'elden-siofra',
                  customScreenshotUrl: 'https://example.test/local-shot.png',
                  createdAt: now,
                  isPinned: true,
                },
              ],
            },
          ],
        },
      ],
      activities: [],
      communityComments: [
        {
          id: 'demo-comment',
          gameId: 'legacy-game-1',
          content: 'Demo comment must not be copied',
          isSpoiler: false,
          createdAt: now,
          isUserAuthored: false,
        },
        {
          id: 'user-comment',
          gameId: 'legacy-game-1',
          content: 'My comment',
          isSpoiler: true,
          spoilerContext: 'Act 1',
          createdAt: now,
          isUserAuthored: true,
        },
      ],
    };

    const token = await getCsrfToken(owner);
    const imported = await owner
      .post('/api/import/local-archive')
      .set('x-csrf-token', token)
      .send(archive)
      .expect(201);
    expect(imported.body.data.summary.diaryEntries).toBe(1);
    expect(imported.body.data.summary.comments).toBe(1);
    expect(imported.body.data.summary.skippedDemoComments).toBe(1);
    expect(imported.body.data.summary.customScreenshotLinksNotCopied).toBe(1);
    expect(imported.body.data.summary.localDataRetained).toBe(true);

    const retryToken = await getCsrfToken(owner);
    await owner
      .post('/api/import/local-archive')
      .set('x-csrf-token', retryToken)
      .send(archive)
      .expect(200)
      .expect(({ body }) => expect(body.data.imported).toBe(false));

    const changedArchive = {
      ...archive,
      games: archive.games.map((game) => ({ ...game, synopsis: 'Changed' })),
    };
    const changedToken = await getCsrfToken(owner);
    await owner
      .post('/api/import/local-archive')
      .set('x-csrf-token', changedToken)
      .send(changedArchive)
      .expect(409);

    const library = await owner.get('/api/library').expect(200);
    expect(library.body.data.games).toHaveLength(1);
    const gameId = library.body.data.games[0].id as string;
    const comments = await owner.get(`/api/comments?gameId=${gameId}`).expect(200);
    expect(comments.body.data.comments).toHaveLength(1);
    expect(comments.body.data.comments[0].content).toBe('My comment');
  });
});
