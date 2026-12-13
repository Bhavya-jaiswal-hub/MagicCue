import { Router } from 'express';
import { getCurrentSubscription, listActivePlans } from '../controllers/subscription.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/plans', listActivePlans);
router.get('/current', requireAuth, getCurrentSubscription);

export default router;
