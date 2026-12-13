import AppError from '../utils/AppError.js';

/**
 * Validate request body, query, or params against a Zod schema.
 */
export const validate =
  (schema, target = 'body') =>
  (req, _res, next) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', details));
    }

    req[target] = result.data;
    return next();
  };
