import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import {
  createComment,
  deleteComment,
  listComments,
  updateComment,
} from '../services/communityService.js';

export const commentsRouter = Router();
commentsRouter.use(requireAuth);

const visibility = z.enum(['private', 'friends', 'public']);
const createSchema = z.object({
  gameId: z.string().uuid(),
  playthroughId: z.string().uuid().optional(),
  content: z.string().trim().min(1).max(10000),
  visibility: visibility.optional(),
  isSpoiler: z.boolean().default(false),
  spoilerContext: z.string().trim().max(200).optional(),
});
const updateSchema = z
  .object({
    content: z.string().trim().min(1).max(10000),
    visibility,
    isSpoiler: z.boolean(),
    spoilerContext: z.string().trim().max(200).nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

function pageSize(value: unknown, fallback: number): number {
  const parsed = z.coerce.number().int().min(1).max(100).safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

function pageOffset(value: unknown): number {
  const parsed = z.coerce.number().int().min(0).max(10000).safeParse(value);
  return parsed.success ? parsed.data : 0;
}

commentsRouter.get(
  '/',
  asyncHandler(async (request, response) => {
    const gameId = z.string().uuid().safeParse(request.query.gameId);
    if (!gameId.success) {
      throw new HttpError(400, 'A valid gameId is required.', 'VALIDATION_ERROR');
    }
    const comments = await listComments(
      request.session.userId!,
      gameId.data,
      pageSize(request.query.limit, 50),
      pageOffset(request.query.offset),
    );
    response.json({ data: { comments } });
  }),
);

commentsRouter.post(
  '/',
  asyncHandler(async (request, response) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new HttpError(400, 'Please check the supplied information.', 'VALIDATION_ERROR');
    }
    const comment = await createComment(request.session.userId!, parsed.data);
    response.status(201).json({ data: { comment } });
  }),
);

commentsRouter.patch(
  '/:commentId',
  asyncHandler(async (request, response) => {
    const commentId = z.string().uuid().safeParse(request.params.commentId);
    const parsed = updateSchema.safeParse(request.body);
    if (!commentId.success || !parsed.success) {
      throw new HttpError(400, 'Please check the supplied information.', 'VALIDATION_ERROR');
    }
    await updateComment(request.session.userId!, commentId.data, parsed.data);
    response.status(204).end();
  }),
);

commentsRouter.delete(
  '/:commentId',
  asyncHandler(async (request, response) => {
    const commentId = z.string().uuid().safeParse(request.params.commentId);
    if (!commentId.success) {
      throw new HttpError(400, 'A valid commentId is required.', 'VALIDATION_ERROR');
    }
    await deleteComment(request.session.userId!, commentId.data);
    response.status(204).end();
  }),
);
