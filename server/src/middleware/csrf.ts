import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { HttpError } from './errors.js';

function equalToken(expected: string | undefined, received: string | undefined): boolean {
  if (!expected || !received) return false;
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export const csrfTokenMatches = equalToken;

export const issueCsrfToken: RequestHandler = (request, response, next) => {
  request.session.csrfToken ??= randomBytes(32).toString('base64url');
  request.session.save((error) => {
    if (error) {
      next(error);
      return;
    }
    response.setHeader('Cache-Control', 'no-store');
    response.json({ data: { csrfToken: request.session.csrfToken } });
  });
};

export const verifyCsrfToken: RequestHandler = (request, _response, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    next();
    return;
  }

  const header = request.header('x-csrf-token');
  if (!csrfTokenMatches(request.session.csrfToken, header)) {
    next(new HttpError(403, 'The request could not be verified.', 'CSRF_INVALID'));
    return;
  }

  next();
};
