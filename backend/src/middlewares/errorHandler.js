import env from '../config/env.js';
import AppError from '../utils/AppError.js';

/**
 * Handle unmatched routes by forwarding a 404 AppError.
 */
export const notFoundHandler = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
};

const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return new AppError('Invalid JSON payload', 400, 'INVALID_JSON');
  }

  if (err?.name === 'CastError') {
    return new AppError(`Invalid value for ${err.path}`, 400, 'INVALID_ID');
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => e.message);
    return new AppError('Validation failed', 400, 'VALIDATION_ERROR', details);
  }

  if (err?.code === 11000) {
    return new AppError('Resource already exists', 409, 'DUPLICATE_RESOURCE');
  }

  return new AppError(
    err?.message || 'Internal server error',
    err?.statusCode || 500,
    err?.code || 'INTERNAL_ERROR'
  );
};

/**
 * Global Express error-handling middleware returning standard JSON error envelopes.
 */
export const errorHandler = (err, _req, res, _next) => {
  const appError = normalizeError(err);
  const statusCode = appError.statusCode || 500;

  if (statusCode >= 500) {
    console.error(`[API Error] ${appError.code}: ${appError.message}`);
  }

  const errorPayload = {
    code: appError.code,
    message:
      statusCode >= 500 && env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : appError.message,
  };

  if (appError.details !== undefined) {
    errorPayload.details = appError.details;
  }

  if (statusCode === 402 || appError.code === 'QUOTA_EXCEEDED') {
    errorPayload.upgradeUrl = appError.upgradeUrl || '/pricing';
  }

  if (env.NODE_ENV !== 'production' && err?.stack) {
    errorPayload.stack = err.stack;
  }

  res.status(statusCode).json({
    success: false,
    error: errorPayload,
  });
};
