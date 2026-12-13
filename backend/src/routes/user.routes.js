import { Router } from 'express';
import { getMyUsage, updateMyProfile } from '../controllers/user.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { updateProfileSchema } from '../validators/user.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/me/usage', getMyUsage);
router.patch('/me', validate(updateProfileSchema, 'body'), updateMyProfile);

export default router;
