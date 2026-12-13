import { Router } from 'express';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notification.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from '../validators/notification.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listNotificationsQuerySchema, 'query'), listNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validate(notificationIdParamSchema, 'params'), markNotificationRead);

export default router;
