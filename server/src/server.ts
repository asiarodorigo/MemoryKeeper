import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import connectPgSimple from 'connect-pg-simple';
import { createRequire } from 'node:module';
import { config } from './config/env.js';
import { pool } from './database/pool.js';
import { verifyCsrfToken } from './middleware/csrf.js';
import { errorHandler, HttpError, notFoundHandler } from './middleware/errors.js';
import { authRouter } from './routes/auth.js';
import { healthRouter } from './routes/health.js';
import {
  activityRouter,
  libraryRouter,
  playthroughRouter,
} from './routes/library.js';
import { diaryRouter, playthroughDiaryRouter } from './routes/diary.js';
import {
  playthroughSessionRouter,
  sessionsRouter,
} from './routes/sessions.js';
import { commentsRouter } from './routes/comments.js';
import { friendsRouter } from './routes/friends.js';
import { screenshotsRouter } from './routes/screenshots.js';
import { importRouter } from './routes/import.js';
import { usersRouter } from './routes/users.js';

export const app = express();
const require = createRequire(import.meta.url);
const sessionMiddleware = require('express-session') as Parameters<
  typeof connectPgSimple
>[0];
const PgSessionStore = connectPgSimple(sessionMiddleware);

app.disable('x-powered-by');
if (config.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, false);
        return;
      }
      if (config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new HttpError(403, 'Origin is not allowed by CORS.', 'ORIGIN_NOT_ALLOWED'));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(
  sessionMiddleware({
    name: config.sessionCookieSecure
      ? '__Host-memorykeeper.sid'
      : 'memorykeeper.sid',
    store: new PgSessionStore({
      pool,
      tableName: 'auth_sessions',
      createTableIfMissing: false,
    }),
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: config.sessionCookieSecure,
      sameSite: config.sessionCookieSameSite,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  }),
);
app.use('/api', verifyCsrfToken);
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/library', libraryRouter);
app.use(
  '/api/playthroughs',
  playthroughRouter,
  playthroughDiaryRouter,
  playthroughSessionRouter,
);
app.use('/api/diary', diaryRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/activity', activityRouter);
app.use('/api/comments', commentsRouter);
app.use('/api/friends', friendsRouter);
app.use('/api/screenshots', screenshotsRouter);
app.use('/api/import', importRouter);
app.use('/api', notFoundHandler);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(config.port, '0.0.0.0', () => {
    console.info(`MemoryKeeper API listening on port ${config.port}`);
  });

  const shutdown = (signal: string) => {
    console.info(`Received ${signal}; shutting down API`);
    server.close((error) => {
      if (error) {
        console.error('Failed to close HTTP server cleanly', error);
        process.exitCode = 1;
      }
      void pool
        .end()
        .then(() => process.exit())
        .catch((poolError: unknown) => {
          console.error('Failed to close PostgreSQL pool', poolError);
          process.exitCode = 1;
          process.exit();
        });
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}
