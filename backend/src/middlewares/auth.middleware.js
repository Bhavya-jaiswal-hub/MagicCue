import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const AUTH_COOKIE_NAME = 'magiccue_token';

/**
 * Verify JWT from HttpOnly cookie, ensure user exists and is active, and attach req.user.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new AppError('Invalid or expired session', 401, 'UNAUTHORIZED');
  }

  const user = await User.findById(decoded.sub).select('-__v');
  if (!user) {
    throw new AppError('User account not found', 401, 'UNAUTHORIZED');
  }

  if (user.status === 'suspended') {
    throw new AppError(
      'Your account has been suspended. Please contact support.',
      403,
      'ACCOUNT_SUSPENDED'
    );
  }

  req.user = user;
  next();
});

/**
 * Restrict route access to specific user roles.
 */
export const requireRole =
  (...allowedRoles) =>
  (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN')
      );
    }
    return next();
  };
