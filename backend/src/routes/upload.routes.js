import { Router } from 'express';
import { createUpload } from '../controllers/upload.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireUploadQuota } from '../middlewares/quota.middleware.js';
import { uploadImageMiddleware } from '../middlewares/upload.middleware.js';

const router = Router();

router.post('/', requireAuth, requireUploadQuota, uploadImageMiddleware, createUpload);

export default router;
