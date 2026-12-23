import type { NextFunction, Request, RequestHandler, Response } from 'express';

type AsyncRouteHandler<T extends Request = Request> = (
  req: T,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

export const asyncHandler =
  <T extends Request = Request>(fn: AsyncRouteHandler<T>): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req as T, res, next)).catch(next);
  };
