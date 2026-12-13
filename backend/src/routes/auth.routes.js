import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { googleAuth, getMe, logout } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { googleAuthSchema } from '../validators/auth.validator.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts, please try again later.',
    },
  },
});

router.post('/google', authLimiter, validate(googleAuthSchema), googleAuth);
router.get('/me', requireAuth, getMe);
router.post('/logout', logout);

export default router;
