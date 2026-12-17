import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import {
  completeScreenshotUpload,
  createScreenshotUpload,
  deleteScreenshot,
  listScreenshots,
} from '../services/screenshotService.js';

export const screenshotsRouter = Router();
screenshotsRouter.use(requireAuth);

const uploadSchema = z.object({
  gameId: z.string().uuid(),
  playthroughId: z.string().uuid().optional(),
  diaryEntryId: z.string().uuid().optional(),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  fileSizeBytes: z.number().int().min(1).max(10 * 1024 * 1024),
  caption: z.string().trim().max(500).optional(),
  visibility: z.enum(['private', 'friends', 'public']).optional(),
});

screenshotsRouter.get(
  '/',
  asyncHandler(async (request, response) => {
    let gameId: string | undefined;
    if (request.query.gameId !== undefined) {
      const parsed = z.string().uuid().safeParse(request.query.gameId);
      if (!parsed.success) {
        throw new HttpError(400, 'A valid gameId is required.', 'VALIDATION_ERROR');
      }
      gameId = parsed.data;
    }
    const screenshots = await listScreenshots(request.session.userId!, gameId);
    response.json({ data: { screenshots } });
  }),
);

screenshotsRouter.post(
  '/upload-url',
  asyncHandler(async (request, response) => {
    const parsed = uploadSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new HttpError(400, 'Please check the supplied information.', 'VALIDATION_ERROR');
    }
    const upload = await createScreenshotUpload(
      request.session.userId!,
      parsed.data,
    );
    response.status(201).json({ data: { upload } });
  }),
);

screenshotsRouter.post(
  '/:screenshotId/complete',
  asyncHandler(async (request, response) => {
    const screenshotId = z.string().uuid().safeParse(request.params.screenshotId);
    if (!screenshotId.success) {
      throw new HttpError(400, 'A valid screenshotId is required.', 'VALIDATION_ERROR');
    }
    await completeScreenshotUpload(request.session.userId!, screenshotId.data);
    response.status(204).end();
  }),
);

screenshotsRouter.delete(
  '/:screenshotId',
  asyncHandler(async (request, response) => {
    const screenshotId = z.string().uuid().safeParse(request.params.screenshotId);
    if (!screenshotId.success) {
      throw new HttpError(400, 'A valid screenshotId is required.', 'VALIDATION_ERROR');
    }
    await deleteScreenshot(request.session.userId!, screenshotId.data);
    response.status(204).end();
  }),
);
