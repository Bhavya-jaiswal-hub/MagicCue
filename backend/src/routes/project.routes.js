import { Router } from 'express';
import {
  deleteProject,
  getProjectById,
  listProjects,
  restoreProject,
  restoreProjectVersion,
  updateProject,
} from '../controllers/project.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  listProjectsQuerySchema,
  projectIdParamSchema,
  updateProjectSchema,
  versionParamsSchema,
} from '../validators/project.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listProjectsQuerySchema, 'query'), listProjects);

router.get('/:projectId', validate(projectIdParamSchema, 'params'), getProjectById);

router.patch(
  '/:projectId',
  validate(projectIdParamSchema, 'params'),
  validate(updateProjectSchema, 'body'),
  updateProject
);

router.delete('/:projectId', validate(projectIdParamSchema, 'params'), deleteProject);

router.post('/:projectId/restore', validate(projectIdParamSchema, 'params'), restoreProject);

router.post(
  '/:projectId/versions/:versionId/restore',
  validate(versionParamsSchema, 'params'),
  restoreProjectVersion
);

export default router;
