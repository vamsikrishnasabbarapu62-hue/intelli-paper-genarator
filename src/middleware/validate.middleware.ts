import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { isValidObjectId } from '../utils/sanitize.js';

export const validateBody =
  <T extends ZodTypeAny>(schema: T) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(ApiError.badRequest('Request body validation failed.', formatZodErrors(result.error), 'VALIDATION_ERROR'));
      return;
    }
    req.body = result.data;
    next();
  };

export const validateQuery =
  <T extends ZodTypeAny>(schema: T) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(ApiError.badRequest('Query parameter validation failed.', formatZodErrors(result.error), 'VALIDATION_ERROR'));
      return;
    }
    req.query = result.data as Request['query'];
    next();
  };

export const validateObjectIdParam =
  (paramName = 'id') =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const rawId = req.params[paramName];
    if (typeof rawId !== 'string' || !isValidObjectId(rawId)) {
      next(ApiError.badRequest(`Invalid ${paramName} identifier format.`, undefined, 'INVALID_ID'));
      return;
    }
    next();
  };

const formatZodErrors = (error: ZodError): Array<{ field: string; message: string }> =>
  error.issues.map((issue) => ({
    field: issue.path.join('.') || 'root',
    message: issue.message,
  }));
