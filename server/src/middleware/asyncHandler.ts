import type { Request, RequestHandler, Response } from 'express';

type AsyncRoute = (
  request: Request,
  response: Response,
) => Promise<unknown>;

export function asyncHandler(route: AsyncRoute): RequestHandler {
  return (request, response, next) => {
    void route(request, response).catch(next);
  };
}
