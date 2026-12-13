import mongoose from 'mongoose';
import { ImageOperation, ImageVersion, Project } from '../models/index.js';
import { removeBackground as clearBackdropRemoveBg } from '../services/clearBackdrop.service.js';
import { deleteResources, uploadVersionBuffer } from '../services/cloudinary.service.js';
import {
  applyCompressTransform,
  applyConvertTransform,
  applyFilterTransform,
  applyResizeTransform,
} from '../services/imageTransform.service.js';
import {
  assertAiCreditAvailable,
  assertStandardOpAvailable,
  incrementAiCredits,
  incrementStandardOps,
} from '../services/quota.service.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const CONTENT_TYPE_BY_FORMAT = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};

const loadProjectAndSourceVersion = async ({ projectId, userId, sourceVersionId }) => {
  const project = await Project.findOne({ _id: projectId, userId, status: 'active' });
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  const targetVersionId = sourceVersionId || project.activeVersionId;
  const sourceVersion = await ImageVersion.findOne({
    _id: targetVersionId,
    projectId,
    userId,
  }).lean();

  if (!sourceVersion) {
    throw new AppError('Source version not found', 404, 'VERSION_NOT_FOUND');
  }

  return { project, sourceVersion };
};

const runVersionedOperation = async ({
  req,
  res,
  operationType,
  provider,
  isAiCredit,
  parameters,
  buildLabel,
  executeTransform,
}) => {
  const { projectId } = req.params;
  const userId = req.user._id;
  const { sourceVersionId } = req.body;

  const { project, sourceVersion } = await loadProjectAndSourceVersion({
    projectId,
    userId,
    sourceVersionId,
  });

  const usageBefore = isAiCredit
    ? await assertAiCreditAvailable(userId)
    : await assertStandardOpAvailable(userId);

  const startedAt = Date.now();
  const operationId = new mongoose.Types.ObjectId();

  const operation = await ImageOperation.create({
    _id: operationId,
    userId,
    projectId: project._id,
    sourceVersionId: sourceVersion._id,
    resultVersionId: null,
    operationType,
    provider,
    parameters,
    status: 'processing',
    creditsCharged: 0,
  });

  let transformedAsset;
  try {
    transformedAsset = await executeTransform(sourceVersion);
  } catch (err) {
    operation.status = 'failed';
    operation.processingTimeMs = Date.now() - startedAt;
    operation.errorCode = err?.code || 'OPERATION_FAILED';
    operation.errorMessage = err?.message || 'Image operation failed';
    operation.creditsCharged = 0;
    await operation.save();
    throw err;
  }

  const latestVersion = await ImageVersion.findOne({ projectId: project._id, userId })
    .sort({ versionNumber: -1 })
    .select('versionNumber')
    .lean();
  const nextVersionNumber = (latestVersion?.versionNumber || project.versionCount || 1) + 1;

  let newVersion;
  try {
    newVersion = await ImageVersion.create({
      userId,
      projectId: project._id,
      parentVersionId: sourceVersion._id,
      operationId: operation._id,
      versionNumber: nextVersionNumber,
      label: buildLabel(transformedAsset),
      isOriginal: false,
      cloudinaryPublicId: transformedAsset.publicId,
      cloudinaryUrl: transformedAsset.url,
      format: transformedAsset.format,
      width: transformedAsset.width,
      height: transformedAsset.height,
      fileSizeBytes: transformedAsset.bytes,
    });
  } catch (dbErr) {
    await Promise.allSettled([deleteResources([transformedAsset.publicId])]);
    operation.status = 'failed';
    operation.processingTimeMs = Date.now() - startedAt;
    operation.errorCode = 'VERSION_PERSISTENCE_FAILED';
    operation.errorMessage = dbErr?.message || 'Failed to save new version';
    await operation.save();
    throw dbErr;
  }

  const creditsCharged = isAiCredit ? 1 : 0;
  operation.status = 'completed';
  operation.resultVersionId = newVersion._id;
  operation.creditsCharged = creditsCharged;
  operation.processingTimeMs = Date.now() - startedAt;

  project.activeVersionId = newVersion._id;
  project.versionCount = nextVersionNumber;

  const [, , updatedUsage] = await Promise.all([
    operation.save(),
    project.save(),
    isAiCredit
      ? incrementAiCredits(userId, usageBefore.periodKey, 1)
      : incrementStandardOps(userId, usageBefore.periodKey, 1),
  ]);

  res.status(201).json({
    success: true,
    data: {
      project,
      version: newVersion,
      operation,
      usage: updatedUsage,
    },
  });
};

/**
 * POST /api/v1/images/:projectId/remove-background
 * Remove background using ClearBackdrop API (DEC-01) and persist transparent PNG in Cloudinary.
 */
export const removeBackground = asyncHandler(async (req, res) => {
  await runVersionedOperation({
    req,
    res,
    operationType: 'remove_bg',
    provider: 'clearbackdrop',
    isAiCredit: true,
    parameters: {},
    buildLabel: () => 'Background Removed',
    executeTransform: async (sourceVersion) => {
      const { pngBuffer } = await clearBackdropRemoveBg({
        sourceUrl: sourceVersion.cloudinaryUrl,
        format: sourceVersion.format,
      });
      return uploadVersionBuffer({
        buffer: pngBuffer,
        userId: req.user._id.toString(),
        format: 'png',
      });
    },
  });
});

/**
 * POST /api/v1/images/:projectId/resize
 */
export const resizeImage = asyncHandler(async (req, res) => {
  const { width, height, maintainAspectRatio, fitMode } = req.body;

  await runVersionedOperation({
    req,
    res,
    operationType: 'resize',
    provider: 'cloudinary',
    isAiCredit: false,
    parameters: { width, height, maintainAspectRatio, fitMode },
    buildLabel: (asset) => `Resized (${asset.width}×${asset.height})`,
    executeTransform: (sourceVersion) =>
      applyResizeTransform({
        sourceUrl: sourceVersion.cloudinaryUrl,
        sourceFormat: sourceVersion.format,
        userId: req.user._id.toString(),
        width,
        height,
        maintainAspectRatio,
        fitMode,
      }),
  });
});

/**
 * POST /api/v1/images/:projectId/compress
 */
export const compressImage = asyncHandler(async (req, res) => {
  const { mode, quality } = req.body;

  await runVersionedOperation({
    req,
    res,
    operationType: 'compress',
    provider: 'cloudinary',
    isAiCredit: false,
    parameters: { mode, quality },
    buildLabel: () => (mode === 'auto' ? 'Compressed (Auto)' : `Compressed (${quality}%)`),
    executeTransform: (sourceVersion) =>
      applyCompressTransform({
        sourceUrl: sourceVersion.cloudinaryUrl,
        sourceFormat: sourceVersion.format,
        userId: req.user._id.toString(),
        mode,
        quality,
      }),
  });
});

/**
 * POST /api/v1/images/:projectId/filter
 */
export const filterImage = asyncHandler(async (req, res) => {
  const { preset, adjustments } = req.body;

  await runVersionedOperation({
    req,
    res,
    operationType: 'filter',
    provider: 'cloudinary',
    isAiCredit: false,
    parameters: { preset, adjustments },
    buildLabel: () => (preset && preset !== 'none' ? `Filter (${preset})` : 'Adjusted Filters'),
    executeTransform: (sourceVersion) =>
      applyFilterTransform({
        sourceUrl: sourceVersion.cloudinaryUrl,
        sourceFormat: sourceVersion.format,
        userId: req.user._id.toString(),
        preset,
        adjustments,
      }),
  });
});

/**
 * POST /api/v1/images/:projectId/convert
 */
export const convertImage = asyncHandler(async (req, res) => {
  const { targetFormat } = req.body;

  await runVersionedOperation({
    req,
    res,
    operationType: 'convert',
    provider: 'cloudinary',
    isAiCredit: false,
    parameters: { targetFormat },
    buildLabel: () => `Converted to ${targetFormat.toUpperCase()}`,
    executeTransform: (sourceVersion) =>
      applyConvertTransform({
        sourceUrl: sourceVersion.cloudinaryUrl,
        userId: req.user._id.toString(),
        targetFormat,
      }),
  });
});

/**
 * GET /api/v1/images/:projectId/versions/:versionId/download
 * Stream the requested version with Content-Disposition: attachment and accurate Content-Type.
 */
export const downloadVersion = asyncHandler(async (req, res) => {
  const { projectId, versionId } = req.params;
  const userId = req.user._id;

  const project = await Project.findOne({ _id: projectId, userId, status: 'active' }).lean();
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  const version = await ImageVersion.findOne({
    _id: versionId,
    projectId,
    userId,
  }).lean();

  if (!version) {
    throw new AppError('Version not found', 404, 'VERSION_NOT_FOUND');
  }

  const ext = (version.format || 'png').toLowerCase();
  const safeBaseName =
    project.name
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'magiccue-image';
  const filename = `${safeBaseName}-v${version.versionNumber}.${ext}`;
  const contentType = CONTENT_TYPE_BY_FORMAT[ext] || 'application/octet-stream';

  let upstream;
  try {
    upstream = await fetch(version.cloudinaryUrl, {
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    throw new AppError('Failed to retrieve image for download', 502, 'DOWNLOAD_FETCH_FAILED');
  }

  if (!upstream.ok) {
    throw new AppError('Failed to retrieve image for download', 502, 'DOWNLOAD_FETCH_FAILED');
  }

  const buffer = Buffer.from(await upstream.arrayBuffer());

  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(buffer.length));
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(buffer);
});
