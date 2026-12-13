import { Router } from 'express';
import {
  getFailedOperations,
  getMetrics,
  getPayments,
  getUsers,
  patchUserStatus,
} from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { csrfProtection } from '../middlewares/csrf.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  listAdminPaymentsQuerySchema,
  listAdminUsersQuerySchema,
  listFailedOperationsQuerySchema,
  updateAdminUserStatusBodySchema,
  updateAdminUserStatusParamsSchema,
} from '../validators/admin.validator.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/metrics', getMetrics);
router.get('/users', validate(listAdminUsersQuerySchema, 'query'), getUsers);
router.patch(
  '/users/:userId/status',
  csrfProtection,
  validate(updateAdminUserStatusParamsSchema, 'params'),
  validate(updateAdminUserStatusBodySchema, 'body'),
  patchUserStatus
);
router.get(
  '/operations/failed',
  validate(listFailedOperationsQuerySchema, 'query'),
  getFailedOperations
);
router.get('/payments', validate(listAdminPaymentsQuerySchema, 'query'), getPayments);

export default router;
