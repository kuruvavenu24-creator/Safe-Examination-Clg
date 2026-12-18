import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { ApiError } from '../utils/apiError.js';

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export interface ValidatedData<TBody = unknown, TQuery = unknown, TParams = unknown> {
  body: TBody;
  query: TQuery;
  params: TParams;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    const validated: ValidatedData = {
      body: req.body,
      query: req.query,
      params: req.params,
    };

    const issues: Array<{ location: string; path: string; message: string }> = [];

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        for (const err of parsed.error.issues) {
          issues.push({
            location: 'body',
            path: err.path.join('.'),
            message: err.message,
          });
        }
      } else {
        req.body = parsed.data;
        validated.body = parsed.data;
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        for (const err of parsed.error.issues) {
          issues.push({
            location: 'query',
            path: err.path.join('.'),
            message: err.message,
          });
        }
      } else {
        validated.query = parsed.data;
      }
    }

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        for (const err of parsed.error.issues) {
          issues.push({
            location: 'params',
            path: err.path.join('.'),
            message: err.message,
          });
        }
      } else {
        validated.params = parsed.data;
      }
    }

    if (issues.length > 0) {
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Request validation failed', issues));
    }

    res.locals.validated = validated;
    return next();
  };
}
