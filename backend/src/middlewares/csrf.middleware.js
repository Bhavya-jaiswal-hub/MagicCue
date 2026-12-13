import env from '../config/env.js';
import AppError from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT_PATHS = new Set(['/api/v1/payments/webhook']);
const ALLOWED_ORIGINS = new Set(env.CLIENT_ORIGINS);

/**
 * Enforce same-origin / allowlisted Origin or Referer on state-changing requests (DEC-03).
 */
export const csrfProtection = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method) || CSRF_EXEMPT_PATHS.has(req.originalUrl.split('?')[0])) {
    return next();
  }

  const origin = req.get('origin');
  if (origin) {
    if (!ALLOWED_ORIGINS.has(origin)) {
      return next(new AppError('Invalid request origin', 403, 'CSRF_FORBIDDEN'));
    }
    return next();
  }

  const referer = req.get('referer');
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (!ALLOWED_ORIGINS.has(refererOrigin)) {
        return next(new AppError('Invalid request referer', 403, 'CSRF_FORBIDDEN'));
      }
      return next();
    } catch {
      return next(new AppError('Invalid request referer', 403, 'CSRF_FORBIDDEN'));
    }
  }

  // Fallback for non-browser clients or stripped Referer: require custom header
  if (req.get('x-requested-with') === 'XMLHttpRequest') {
    return next();
  }

  return next(new AppError('CSRF validation failed', 403, 'CSRF_FORBIDDEN'));
};
