import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { getUserById, updateUserProfile } from '../services/authService.js';

export const usersRouter = Router();
usersRouter.use(requireAuth);

usersRouter.get(
  '/me',
  asyncHandler(async (request, response) => {
    const user = await getUserById(request.session.userId!);
    if (!user) {
      throw new HttpError(401, 'Authentication is required.', 'UNAUTHENTICATED');
    }
    response.json({ data: { user } });
  }),
);

usersRouter.patch(
  '/me',
  asyncHandler(async (request, response) => {
    const schema = z
      .object({
        displayName: z.string().trim().min(1).max(80),
        nickname: z.string().trim().min(3).max(24).regex(/^@?[a-zA-Z0-9_]+$/),
        bio: z.string().trim().max(1000),
        favoriteGenre: z.string().trim().max(100),
        primaryPlatform: z.string().trim().max(100),
        avatarAccent: z.string().trim().max(32),
      })
      .partial()
      .refine((value) => Object.keys(value).length > 0);
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      throw new HttpError(400, 'Please check the supplied information.', 'VALIDATION_ERROR');
    }
    const user = await updateUserProfile(request.session.userId!, parsed.data);
    response.json({ data: { user } });
  }),
);
