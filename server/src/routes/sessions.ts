import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import {
  deleteSession,
  listSessions,
  startSession,
  updateSession,
} from '../services/sessionService.js';

export const sessionsRouter = Router();
export const playthroughSessionRouter = Router();

const startSchema = z.object({
  startedAt: z.string().datetime().optional(),
  notes: z.string().max(4000).optional(),
});

const updateSchema = z
  .object({
    endedAt: z.string().datetime().nullable(),
    durationMinutes: z.number().int().min(0).max(100000).nullable(),
    notes: z.string().max(4000),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, 'Please check the supplied information.', 'VALIDATION_ERROR');
  }
  return result.data;
}

sessionsRouter.use(requireAuth);
playthroughSessionRouter.use(requireAuth);

sessionsRouter.get(
  '/',
  asyncHandler(async (request, response) => {
    const playthroughId = request.query.playthroughId
      ? z.string().uuid().safeParse(request.query.playthroughId)
      : undefined;
    if (playthroughId && !playthroughId.success) {
      throw new HttpError(400, 'A valid playthroughId is required.', 'VALIDATION_ERROR');
    }
    const sessions = await listSessions(
      request.session.userId!,
      playthroughId?.success ? playthroughId.data : undefined,
    );
    response.json({ data: { sessions } });
  }),
);

sessionsRouter.patch(
  '/:sessionId',
  asyncHandler(async (request, response) => {
    const sessionId = z.string().uuid().safeParse(request.params.sessionId);
    if (!sessionId.success) {
      throw new HttpError(400, 'A valid sessionId is required.', 'VALIDATION_ERROR');
    }
    await updateSession(
      request.session.userId!,
      sessionId.data,
      parse(updateSchema, request.body),
    );
    response.status(204).end();
  }),
);

sessionsRouter.delete(
  '/:sessionId',
  asyncHandler(async (request, response) => {
    const sessionId = z.string().uuid().safeParse(request.params.sessionId);
    if (!sessionId.success) {
      throw new HttpError(400, 'A valid sessionId is required.', 'VALIDATION_ERROR');
    }
    await deleteSession(request.session.userId!, sessionId.data);
    response.status(204).end();
  }),
);

playthroughSessionRouter.post(
  '/:playthroughId/sessions',
  asyncHandler(async (request, response) => {
    const playthroughId = z.string().uuid().safeParse(request.params.playthroughId);
    if (!playthroughId.success) {
      throw new HttpError(400, 'A valid playthroughId is required.', 'VALIDATION_ERROR');
    }
    const session = await startSession(
      request.session.userId!,
      playthroughId.data,
      parse(startSchema, request.body),
    );
    response.status(201).json({ data: { session } });
  }),
);
