import { Router } from 'express';
import { getHistory } from '../controllers/history.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { listHistoryQuerySchema } from '../validators/history.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listHistoryQuerySchema, 'query'), getHistory);

export default router;
