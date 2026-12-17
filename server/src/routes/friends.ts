import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import {
  acceptFriendRequest,
  listFriends,
  removeFriend,
  sendFriendRequest,
} from '../services/friendsService.js';

export const friendsRouter = Router();
friendsRouter.use(requireAuth);

friendsRouter.get(
  '/',
  asyncHandler(async (request, response) => {
    const friends = await listFriends(request.session.userId!);
    response.json({ data: { friends } });
  }),
);

friendsRouter.post(
  '/',
  asyncHandler(async (request, response) => {
    const parsed = z.object({ nickname: z.string().trim().min(3).max(25) }).safeParse(request.body);
    if (!parsed.success) {
      throw new HttpError(400, 'A valid nickname is required.', 'VALIDATION_ERROR');
    }
    await sendFriendRequest(request.session.userId!, parsed.data.nickname);
    response.status(201).json({ data: { status: 'pending' } });
  }),
);

friendsRouter.patch(
  '/:friendId',
  asyncHandler(async (request, response) => {
    const friendId = z.string().uuid().safeParse(request.params.friendId);
    if (!friendId.success) {
      throw new HttpError(400, 'A valid friendId is required.', 'VALIDATION_ERROR');
    }
    await acceptFriendRequest(request.session.userId!, friendId.data);
    response.status(204).end();
  }),
);

friendsRouter.delete(
  '/:friendId',
  asyncHandler(async (request, response) => {
    const friendId = z.string().uuid().safeParse(request.params.friendId);
    if (!friendId.success) {
      throw new HttpError(400, 'A valid friendId is required.', 'VALIDATION_ERROR');
    }
    await removeFriend(request.session.userId!, friendId.data);
    response.status(204).end();
  }),
);
