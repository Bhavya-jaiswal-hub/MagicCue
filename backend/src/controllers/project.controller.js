import { Image, ImageOperation, ImageVersion, Project } from '../models/index.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const OPERATION_FILTER_ALIAS = {
  bg: 'remove_bg',
  filters: 'filter',
};

/**
 * GET /api/v1/projects
 * List active projects scoped to req.user with search, sort, optional operation filter, and pagination.
 */
export const listProjects = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { search = '', sort = 'newest', operationType = 'all', page = 1, limit = 12 } = req.query;

  const filter = { userId, status: 'active' };

  if (search) {
    filter.name = { $regex: escapeRegex(search), $options: 'i' };
  }

  if (operationType && operationType !== 'all') {
    const mappedType = OPERATION_FILTER_ALIAS[operationType] || operationType;
    const matchingProjectIds = await ImageOperation.distinct('projectId', {
      userId,
      operationType: mappedType,
      status: 'completed',
    });
    filter._id = { $in: matchingProjectIds };
  }

  const sortMap = {
    newest: { updatedAt: -1, _id: -1 },
    updatedAt: { updatedAt: -1, _id: -1 },
    recent: { updatedAt: -1, _id: -1 },
    oldest: { updatedAt: 1, _id: 1 },
    name: { name: 1, updatedAt: -1 },
  };
  const sortSpec = sortMap[sort] || sortMap.newest;

  const skip = (page - 1) * limit;

  const [total, projects] = await Promise.all([
    Project.countDocuments(filter),
    Project.find(filter)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'activeVersionId',
        select: 'cloudinaryUrl format width height fileSizeBytes versionNumber label',
      })
      .populate({
        path: 'originalImageId',
        select: 'cloudinaryUrl format width height fileSizeBytes',
      })
      .lean(),
  ]);

  const projectIds = projects.map((p) => p._id);
  const latestOps =
    projectIds.length > 0
      ? await ImageOperation.aggregate([
          {
            $match: {
              userId,
              projectId: { $in: projectIds },
              status: 'completed',
            },
          },
          { $sort: { createdAt: -1 } },
          {
            $group: {
              _id: '$projectId',
              operationType: { $first: '$operationType' },
            },
          },
        ])
      : [];

  const opTypeByProjectId = new Map(latestOps.map((op) => [op._id.toString(), op.operationType]));

  const items = projects.map((project) => {
    const activeVersion =
      project.activeVersionId && typeof project.activeVersionId === 'object'
        ? project.activeVersionId
        : null;
    const originalImage =
      project.originalImageId && typeof project.originalImageId === 'object'
        ? project.originalImageId
        : null;

    const thumbnailUrl = activeVersion?.cloudinaryUrl || originalImage?.cloudinaryUrl || '';
    const activeVersionId =
      activeVersion?._id?.toString() || project.activeVersionId?.toString() || null;

    return {
      _id: project._id,
      id: project._id.toString(),
      name: project.name,
      status: project.status,
      versionCount: project.versionCount,
      activeVersionId,
      originalImageId:
        originalImage?._id?.toString() || project.originalImageId?.toString() || null,
      thumbnailUrl,
      activeImageUrl: thumbnailUrl,
      activeFormat: activeVersion?.format || originalImage?.format || 'png',
      width: activeVersion?.width || originalImage?.width || null,
      height: activeVersion?.height || originalImage?.height || null,
      fileSizeBytes: activeVersion?.fileSizeBytes || originalImage?.fileSizeBytes || null,
      activeVersionNumber: activeVersion?.versionNumber || 1,
      activeVersionLabel: activeVersion?.label || 'Original',
      lastOperationType: opTypeByProjectId.get(project._id.toString()) || null,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  });

  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.status(200).json({
    success: true,
    data: {
      items,
      total,
      page,
      limit,
      totalPages,
    },
  });
});

/**
 * GET /api/v1/projects/:projectId
 * Return project metadata, immutable original image, versions, and operations scoped to req.user.
 */
export const getProjectById = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user._id;

  const project = await Project.findOne({ _id: projectId, userId, status: 'active' }).lean();
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  const [originalImage, versions, operations] = await Promise.all([
    Image.findOne({ _id: project.originalImageId, projectId, userId }).lean(),
    ImageVersion.find({ projectId, userId }).sort({ versionNumber: 1 }).lean(),
    ImageOperation.find({ projectId, userId }).sort({ createdAt: -1 }).lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      project,
      originalImage,
      versions,
      operations,
    },
  });
});

/**
 * PATCH /api/v1/projects/:projectId
 * Rename project or switch activeVersionId (validating ownership & version membership).
 */
export const updateProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { name, activeVersionId } = req.body;
  const userId = req.user._id;

  const project = await Project.findOne({ _id: projectId, userId, status: 'active' });
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  if (activeVersionId !== undefined) {
    const version = await ImageVersion.findOne({
      _id: activeVersionId,
      projectId,
      userId,
    })
      .select('_id')
      .lean();

    if (!version) {
      throw new AppError(
        'Target version does not belong to this project',
        404,
        'VERSION_NOT_FOUND'
      );
    }

    project.activeVersionId = version._id;
  }

  if (name !== undefined) {
    project.name = name;
  }

  await project.save();

  res.status(200).json({
    success: true,
    data: {
      project,
    },
  });
});

/**
 * POST /api/v1/projects/:projectId/versions/:versionId/restore
 * Non-destructively restore a previous version by creating a new vN+1 ImageVersion (DISC-05).
 */
export const restoreProjectVersion = asyncHandler(async (req, res) => {
  const { projectId, versionId } = req.params;
  const userId = req.user._id;

  const project = await Project.findOne({ _id: projectId, userId, status: 'active' });
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  const sourceVersion = await ImageVersion.findOne({
    _id: versionId,
    projectId,
    userId,
  }).lean();

  if (!sourceVersion) {
    throw new AppError('Version not found', 404, 'VERSION_NOT_FOUND');
  }

  const latestVersion = await ImageVersion.findOne({ projectId, userId })
    .sort({ versionNumber: -1 })
    .select('versionNumber')
    .lean();

  const nextVersionNumber = (latestVersion?.versionNumber || project.versionCount || 1) + 1;

  const restoredVersion = await ImageVersion.create({
    userId,
    projectId,
    parentVersionId: sourceVersion._id,
    operationId: null,
    versionNumber: nextVersionNumber,
    label: `Restored from v${sourceVersion.versionNumber}`,
    isOriginal: false,
    cloudinaryPublicId: sourceVersion.cloudinaryPublicId,
    cloudinaryUrl: sourceVersion.cloudinaryUrl,
    format: sourceVersion.format,
    width: sourceVersion.width,
    height: sourceVersion.height,
    fileSizeBytes: sourceVersion.fileSizeBytes,
  });

  project.activeVersionId = restoredVersion._id;
  project.versionCount = nextVersionNumber;
  await project.save();

  res.status(201).json({
    success: true,
    data: {
      project,
      version: restoredVersion,
    },
  });
});

/**
 * DELETE /api/v1/projects/:projectId
 * Soft-delete project with a 30-day recovery grace period (DEC-06).
 * Does NOT immediately delete Cloudinary assets.
 */
export const deleteProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user._id;

  const project = await Project.findOne({ _id: projectId, userId, status: 'active' });
  if (!project) {
    throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
  }

  const now = new Date();
  project.status = 'deleted';
  project.deletedAt = now;
  project.purgeAfter = new Date(now.getTime() + THIRTY_DAYS_MS);
  await project.save();

  res.status(200).json({
    success: true,
    message: 'Project deleted. It can be restored within 30 days before permanent cleanup.',
    data: {
      project,
    },
  });
});

/**
 * POST /api/v1/projects/:projectId/restore
 * Restore a soft-deleted project within its 30-day grace period (DEC-06).
 */
export const restoreProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const userId = req.user._id;

  const project = await Project.findOne({ _id: projectId, userId, status: 'deleted' });
  if (!project) {
    throw new AppError('Deleted project not found', 404, 'PROJECT_NOT_FOUND');
  }

  if (project.purgeAfter && project.purgeAfter <= new Date()) {
    throw new AppError(
      'The 30-day recovery window for this project has expired.',
      410,
      'RESTORE_WINDOW_EXPIRED'
    );
  }

  project.status = 'active';
  project.deletedAt = null;
  project.purgeAfter = null;
  await project.save();

  res.status(200).json({
    success: true,
    message: 'Project restored successfully.',
    data: {
      project,
    },
  });
});
