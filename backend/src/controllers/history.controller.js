import { ImageOperation } from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/v1/history
 * Paginated account-level ImageOperation log scoped to req.user._id (BE-12).
 */
export const getHistory = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { operationType = '', status = '', page = 1, limit = 20 } = req.query;

  const filter = { userId };

  if (operationType && operationType !== 'all') {
    filter.operationType = operationType;
  }

  if (status && status !== 'all') {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [total, operations] = await Promise.all([
    ImageOperation.countDocuments(filter),
    ImageOperation.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'projectId',
        select: 'name status activeVersionId',
      })
      .populate({
        path: 'sourceVersionId',
        select: 'cloudinaryUrl format width height versionNumber',
      })
      .populate({
        path: 'resultVersionId',
        select: 'cloudinaryUrl format width height versionNumber fileSizeBytes',
      })
      .lean(),
  ]);

  const items = operations.map((op) => {
    const project = op.projectId && typeof op.projectId === 'object' ? op.projectId : null;
    const sourceVersion =
      op.sourceVersionId && typeof op.sourceVersionId === 'object' ? op.sourceVersionId : null;
    const resultVersion =
      op.resultVersionId && typeof op.resultVersionId === 'object' ? op.resultVersionId : null;

    return {
      _id: op._id,
      id: op._id.toString(),
      projectId: project?._id?.toString() || op.projectId?.toString() || null,
      projectName: project?.name || 'Deleted Project',
      projectStatus: project?.status || 'deleted',
      operationType: op.operationType,
      provider: op.provider,
      parameters: op.parameters || {},
      status: op.status,
      creditsCharged: op.status === 'failed' ? 0 : (op.creditsCharged ?? 0),
      processingTimeMs: op.processingTimeMs ?? null,
      errorCode: op.errorCode || null,
      errorMessage: op.errorMessage || null,
      sourceVersionId: sourceVersion?._id?.toString() || null,
      sourceThumbnailUrl: sourceVersion?.cloudinaryUrl || '',
      resultVersionId: resultVersion?._id?.toString() || null,
      resultThumbnailUrl: resultVersion?.cloudinaryUrl || '',
      resultFormat: resultVersion?.format || null,
      resultWidth: resultVersion?.width || null,
      resultHeight: resultVersion?.height || null,
      resultFileSizeBytes: resultVersion?.fileSizeBytes || null,
      createdAt: op.createdAt,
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
