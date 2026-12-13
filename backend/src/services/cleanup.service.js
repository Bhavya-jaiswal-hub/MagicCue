import { Image, ImageOperation, ImageVersion, Project } from '../models/index.js';
import { deleteResources } from './cloudinary.service.js';

const CLOUDINARY_BATCH_SIZE = 100;

/**
 * Purge soft-deleted projects whose 30-day grace period (purgeAfter) has elapsed (DEC-06).
 * Deletes Cloudinary assets first and only removes MongoDB records after Cloudinary succeeds.
 */
export const cleanupExpiredProjects = async ({ now = new Date(), batchSize = 50 } = {}) => {
  const expiredProjects = await Project.find({
    status: 'deleted',
    purgeAfter: { $ne: null, $lte: now },
  })
    .limit(batchSize)
    .lean();

  const summary = {
    processed: expiredProjects.length,
    purged: 0,
    failed: 0,
    cloudinaryAssetsDeleted: 0,
    errors: [],
  };

  for (const project of expiredProjects) {
    const projectId = project._id;
    const userId = project.userId;

    try {
      const [images, versions] = await Promise.all([
        Image.find({ projectId, userId }).select('cloudinaryPublicId').lean(),
        ImageVersion.find({ projectId, userId }).select('cloudinaryPublicId').lean(),
      ]);

      const publicIds = Array.from(
        new Set(
          [...images, ...versions]
            .map((doc) => doc.cloudinaryPublicId)
            .filter((id) => typeof id === 'string' && id.trim().length > 0)
        )
      );

      for (let i = 0; i < publicIds.length; i += CLOUDINARY_BATCH_SIZE) {
        const chunk = publicIds.slice(i, i + CLOUDINARY_BATCH_SIZE);
        await deleteResources(chunk);
        summary.cloudinaryAssetsDeleted += chunk.length;
      }

      await Promise.all([
        ImageOperation.deleteMany({ projectId, userId }),
        ImageVersion.deleteMany({ projectId, userId }),
        Image.deleteMany({ projectId, userId }),
      ]);
      await Project.deleteOne({ _id: projectId, userId });

      summary.purged += 1;
    } catch (error) {
      summary.failed += 1;
      summary.errors.push({
        projectId: projectId.toString(),
        message: error?.message || 'Cleanup failed',
      });
    }
  }

  return summary;
};
