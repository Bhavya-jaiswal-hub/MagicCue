import path from 'node:path';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Image, ImageVersion, Project } from '../models/index.js';
import { deleteResources, uploadOriginalImage } from '../services/cloudinary.service.js';
import { incrementStorageUsed } from '../services/quota.service.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateImageMagicBytes } from '../utils/magicBytes.js';

const uploadBodySchema = z.object({
  projectName: z.string().trim().max(100).optional(),
});

const deriveProjectName = (rawProjectName, originalFilename) => {
  if (rawProjectName && rawProjectName.trim().length > 0) {
    return rawProjectName.trim().slice(0, 100);
  }

  const baseName = path
    .basename(originalFilename || '', path.extname(originalFilename || ''))
    .trim();
  if (baseName.length > 0) {
    return baseName.slice(0, 100);
  }

  return 'Untitled Project';
};

/**
 * POST /api/v1/uploads
 * Validate image magic bytes, upload immutable original to Cloudinary, and create Project + Image + v1.
 */
export const createUpload = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Image file is required', 400, 'MISSING_FILE');
  }

  const parsedBody = uploadBodySchema.safeParse(req.body || {});
  if (!parsedBody.success) {
    throw new AppError('Invalid project name', 400, 'VALIDATION_ERROR', parsedBody.error.issues);
  }

  const { mimeType, ext } = await validateImageMagicBytes(req.file.buffer, req.file.mimetype);
  const projectName = deriveProjectName(parsedBody.data.projectName, req.file.originalname);

  const userId = req.user._id;
  const cloudinaryAsset = await uploadOriginalImage({
    buffer: req.file.buffer,
    userId: userId.toString(),
  });

  const projectId = new mongoose.Types.ObjectId();
  const originalImageId = new mongoose.Types.ObjectId();
  const initialVersionId = new mongoose.Types.ObjectId();
  const format = cloudinaryAsset.format || ext;

  try {
    const [project, originalImage, initialVersion] = await Promise.all([
      Project.create({
        _id: projectId,
        userId,
        name: projectName,
        originalImageId,
        activeVersionId: initialVersionId,
        versionCount: 1,
        status: 'active',
        deletedAt: null,
        purgeAfter: null,
      }),
      Image.create({
        _id: originalImageId,
        userId,
        projectId,
        cloudinaryPublicId: cloudinaryAsset.publicId,
        cloudinaryUrl: cloudinaryAsset.url,
        originalFilename: req.file.originalname || `upload.${format}`,
        mimeType,
        format,
        width: cloudinaryAsset.width,
        height: cloudinaryAsset.height,
        fileSizeBytes: cloudinaryAsset.bytes ?? req.file.size,
        isOriginal: true,
      }),
      ImageVersion.create({
        _id: initialVersionId,
        userId,
        projectId,
        parentVersionId: null,
        operationId: null,
        versionNumber: 1,
        label: 'Original',
        isOriginal: true,
        cloudinaryPublicId: cloudinaryAsset.publicId,
        cloudinaryUrl: cloudinaryAsset.url,
        format,
        width: cloudinaryAsset.width,
        height: cloudinaryAsset.height,
        fileSizeBytes: cloudinaryAsset.bytes ?? req.file.size,
      }),
    ]);

    const storedBytes = cloudinaryAsset.bytes ?? req.file.size;
    await incrementStorageUsed(userId, storedBytes);

    res.status(201).json({
      success: true,
      data: {
        project,
        originalImage,
        initialVersion,
      },
    });
  } catch (dbError) {
    // Rollback any partial DB records and remove the uploaded Cloudinary asset so no orphans remain
    await Promise.allSettled([
      Project.deleteOne({ _id: projectId }),
      Image.deleteOne({ _id: originalImageId }),
      ImageVersion.deleteOne({ _id: initialVersionId }),
      deleteResources([cloudinaryAsset.publicId]),
    ]);
    throw dbError;
  }
});
