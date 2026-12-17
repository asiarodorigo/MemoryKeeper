import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { importLocalArchive } from '../services/archiveImportService.js';

export const importRouter = Router();
importRouter.use(requireAuth);

importRouter.post(
  '/local-archive',
  asyncHandler(async (request, response) => {
    const result = await importLocalArchive(request.session.userId!, request.body);
    response.status(result.imported ? 201 : 200).json({ data: result });
  }),
);
