import { Router } from 'express';
import type { Request } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { issueCsrfToken } from '../middleware/csrf.js';
import {
  authenticateUser,
  getUserById,
  registerUser,
} from '../services/authService.js';

export const authRouter = Router();

const authenticationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'TOO_MANY_ATTEMPTS',
      message: 'Too many authentication attempts. Try again later.',
    },
  },
});

function regenerateSession(session: Request['session']): Promise<void> {
  return new Promise((resolve, reject) => {
    session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(session: Request['session']): Promise<void> {
  return new Promise((resolve, reject) => {
    session.save((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(session: Request['session']): Promise<void> {
  return new Promise((resolve, reject) => {
    session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

authRouter.get('/csrf', issueCsrfToken);

authRouter.post(
  '/register',
  authenticationLimiter,
  asyncHandler(async (request, response) => {
    const user = await registerUser(request.body);
    await regenerateSession(request.session);
    request.session.userId = user.id;
    await saveSession(request.session);
    response.status(201).json({ data: { user } });
  }),
);

authRouter.post(
  '/login',
  authenticationLimiter,
  asyncHandler(async (request, response) => {
    const user = await authenticateUser(request.body);
    await regenerateSession(request.session);
    request.session.userId = user.id;
    await saveSession(request.session);
    response.json({ data: { user } });
  }),
);

authRouter.get(
  '/session',
  asyncHandler(async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
      response.json({ data: { authenticated: false, user: null } });
      return;
    }

    const user = await getUserById(userId);
    if (!user) {
      await destroySession(request.session);
      response.clearCookie('memorykeeper.sid');
      response.clearCookie('__Host-memorykeeper.sid');
      response.json({ data: { authenticated: false, user: null } });
      return;
    }

    response.json({ data: { authenticated: true, user } });
  }),
);

authRouter.post(
  '/logout',
  asyncHandler(async (request, response) => {
    if (request.session.userId) {
      await destroySession(request.session);
    }
    response.clearCookie('memorykeeper.sid');
    response.clearCookie('__Host-memorykeeper.sid');
    response.status(204).end();
  }),
);
