import env from '../config/env.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AUTH_COOKIE_NAME } from '../middlewares/auth.middleware.js';
import * as authService from '../services/auth.service.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const getCookieOptions = (maxAge) => {
  const isProduction = env.NODE_ENV === 'production';
  const hasCustomDomain = Boolean(env.COOKIE_DOMAIN);
  const defaultSameSite = isProduction && !hasCustomDomain ? 'none' : 'lax';
  const sameSite = env.COOKIE_SAME_SITE || defaultSameSite;
  const secure = sameSite === 'none' ? true : isProduction;

  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    ...(hasCustomDomain ? { domain: env.COOKIE_DOMAIN } : {}),
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
};

/**
 * POST /api/v1/auth/google
 */
export const googleAuth = asyncHandler(async (req, res) => {
  const { token, user, subscription, usage } = await authService.loginWithGoogle(req.body.idToken);

  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(SEVEN_DAYS_MS));

  res.status(200).json({
    success: true,
    data: {
      user,
      subscription,
      usage,
    },
  });
});

/**
 * GET /api/v1/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  const session = await authService.getAuthenticatedSession(req.user);

  res.status(200).json({
    success: true,
    data: session,
  });
});

/**
 * POST /api/v1/auth/logout
 */
export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});
