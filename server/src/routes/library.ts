import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import {
  addGameToLibrary,
  createPlaythrough,
  getLibrary,
  listActivity,
  removeGameFromLibrary,
  selectActivePlaythrough,
  updateGameStatus,
  updatePlaythrough,
} from '../services/libraryService.js';

export const libraryRouter = Router();
export const activityRouter = Router();

const statusSchema = z.enum([
  'not_started',
  'in_progress',
  'completed',
  'on_hold',
  'dropped',
]);

const addGameSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(220).optional(),
  developer: z.string().trim().max(200).optional(),
  releaseYear: z.number().int().min(1950).max(2200).optional(),
  genres: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  platform: z.string().trim().max(100).optional(),
  status: statusSchema.optional(),
  dominantColor: z.string().max(32).optional(),
  secondaryColor: z.string().max(32).optional(),
  coverTheme: z.string().trim().max(80).optional(),
  customCoverUrl: z.string().url().max(2048).optional(),
  synopsis: z.string().max(4000).optional(),
  initialPlaythroughName: z.string().trim().max(100).optional(),
  whereILeftOff: z.string().trim().max(4000).optional(),
});

const playthroughSchema = z.object({
  name: z.string().trim().min(1).max(100),
  platform: z.string().trim().max(100).default(''),
  whereLeftOff: z.string().trim().max(4000).default(''),
});

const updatePlaythroughSchema = z
  .object({
    whereLeftOff: z.string().trim().max(4000),
    nextGoal: z.string().trim().max(1000).nullable(),
    hoursPlayed: z.number().min(0).max(100000),
    isCompleted: z.boolean(),
    name: z.string().trim().min(1).max(100),
    platform: z.string().trim().max(100),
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

libraryRouter.use(requireAuth);
activityRouter.use(requireAuth);

libraryRouter.get(
  '/',
  asyncHandler(async (request, response) => {
    const games = await getLibrary(request.session.userId!);
    response.json({ data: { games } });
  }),
);

libraryRouter.post(
  '/',
  asyncHandler(async (request, response) => {
    const game = await addGameToLibrary(
      request.session.userId!,
      parse(addGameSchema, request.body),
    );
    response.status(201).json({ data: { game } });
  }),
);

libraryRouter.patch(
  '/:gameId/status',
  asyncHandler(async (request, response) => {
    const input = parse(z.object({ status: statusSchema }), request.body);
    await updateGameStatus(request.session.userId!, request.params.gameId, input.status);
    response.status(204).end();
  }),
);

libraryRouter.patch(
  '/:gameId/active-playthrough',
  asyncHandler(async (request, response) => {
    const input = parse(
      z.object({ playthroughId: z.string().uuid() }),
      request.body,
    );
    await selectActivePlaythrough(
      request.session.userId!,
      request.params.gameId,
      input.playthroughId,
    );
    response.status(204).end();
  }),
);

libraryRouter.post(
  '/:gameId/playthroughs',
  asyncHandler(async (request, response) => {
    const input = parse(playthroughSchema, request.body);
    const playthroughId = await createPlaythrough(
      request.session.userId!,
      request.params.gameId,
      input.name,
      input.platform,
      input.whereLeftOff,
    );
    response.status(201).json({ data: { playthroughId } });
  }),
);

libraryRouter.delete(
  '/:gameId',
  asyncHandler(async (request, response) => {
    await removeGameFromLibrary(request.session.userId!, request.params.gameId);
    response.status(204).end();
  }),
);

export const playthroughRouter = Router();
playthroughRouter.use(requireAuth);
playthroughRouter.patch(
  '/:playthroughId',
  asyncHandler(async (request, response) => {
    const input = parse(updatePlaythroughSchema, request.body);
    await updatePlaythrough(
      request.session.userId!,
      request.params.playthroughId,
      input,
    );
    response.status(204).end();
  }),
);

activityRouter.get(
  '/',
  asyncHandler(async (request, response) => {
    const activities = await listActivity(request.session.userId!);
    response.json({ data: { activities } });
  }),
);
