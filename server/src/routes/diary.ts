import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import {
  createDiaryEntry,
  deleteDiaryEntry,
  listDiaryEntries,
  listSharedDiaryEntries,
  updateDiaryEntry,
} from '../services/diaryService.js';

export const diaryRouter = Router();
export const playthroughDiaryRouter = Router();

const categories = ['note', 'event', 'reminder', 'lore', 'screenshot'] as const;
const visibilities = ['private', 'friends', 'public'] as const;

const entrySchema = z.object({
  category: z.enum(categories).optional(),
  title: z.string().trim().max(200).optional(),
  content: z.string().trim().min(1).max(10000),
  locationOrCharacter: z.string().trim().max(200).optional(),
  sessionId: z.string().uuid().optional(),
  screenshotSceneId: z.string().trim().max(100).optional(),
  screenshotCaption: z.string().trim().max(500).optional(),
  isPinned: z.boolean().optional(),
  visibility: z.enum(visibilities).optional(),
});

const patchSchema = entrySchema
  .omit({ sessionId: true })
  .partial()
  .extend({
    title: z.string().trim().max(200).nullable().optional(),
    locationOrCharacter: z.string().trim().max(200).nullable().optional(),
    screenshotSceneId: z.string().trim().max(100).nullable().optional(),
    screenshotCaption: z.string().trim().max(500).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, 'Please check the supplied information.', 'VALIDATION_ERROR');
  }
  return result.data;
}

function pageSize(value: unknown, fallback: number): number {
  const parsed = z.coerce.number().int().min(1).max(100).safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

function pageOffset(value: unknown): number {
  const parsed = z.coerce.number().int().min(0).max(10000).safeParse(value);
  return parsed.success ? parsed.data : 0;
}

diaryRouter.use(requireAuth);
playthroughDiaryRouter.use(requireAuth);

diaryRouter.get(
  '/',
  asyncHandler(async (request, response) => {
    const gameIdResult = request.query.gameId
      ? z.string().uuid().safeParse(request.query.gameId)
      : undefined;
    if (gameIdResult && !gameIdResult.success) {
      throw new HttpError(400, 'A valid gameId is required.', 'VALIDATION_ERROR');
    }
    const entries = await listDiaryEntries(request.session.userId!, {
      gameId: gameIdResult?.success ? gameIdResult.data : undefined,
      limit: pageSize(request.query.limit, 50),
      offset: pageOffset(request.query.offset),
    });
    response.json({ data: { entries } });
  }),
);

diaryRouter.get(
  '/shared',
  asyncHandler(async (request, response) => {
    const gameId = z.string().uuid().safeParse(request.query.gameId);
    if (!gameId.success) {
      throw new HttpError(400, 'A valid gameId is required.', 'VALIDATION_ERROR');
    }
    const entries = await listSharedDiaryEntries(
      request.session.userId!,
      gameId.data,
      pageSize(request.query.limit, 50),
      pageOffset(request.query.offset),
    );
    response.json({ data: { entries } });
  }),
);

diaryRouter.patch(
  '/:entryId',
  asyncHandler(async (request, response) => {
    const entryId = z.string().uuid().safeParse(request.params.entryId);
    if (!entryId.success) {
      throw new HttpError(400, 'A valid entryId is required.', 'VALIDATION_ERROR');
    }
    const input = parse(patchSchema, request.body);
    await updateDiaryEntry(request.session.userId!, entryId.data, input);
    response.status(204).end();
  }),
);

diaryRouter.delete(
  '/:entryId',
  asyncHandler(async (request, response) => {
    const entryId = z.string().uuid().safeParse(request.params.entryId);
    if (!entryId.success) {
      throw new HttpError(400, 'A valid entryId is required.', 'VALIDATION_ERROR');
    }
    await deleteDiaryEntry(request.session.userId!, entryId.data);
    response.status(204).end();
  }),
);

playthroughDiaryRouter.post(
  '/:playthroughId/diary',
  asyncHandler(async (request, response) => {
    const playthroughId = z.string().uuid().safeParse(request.params.playthroughId);
    if (!playthroughId.success) {
      throw new HttpError(400, 'A valid playthroughId is required.', 'VALIDATION_ERROR');
    }
    const entry = await createDiaryEntry(
      request.session.userId!,
      playthroughId.data,
      parse(entrySchema, request.body),
    );
    response.status(201).json({ data: { entry } });
  }),
);
