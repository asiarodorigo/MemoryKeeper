import type { RequestHandler } from 'express';
import { HttpError } from './errors.js';

export const requireAuth: RequestHandler = (request, _response, next) => {
  if (!request.session.userId) {
    next(new HttpError(401, 'Authentication is required.', 'UNAUTHENTICATED'));
    return;
  }
  next();
};
