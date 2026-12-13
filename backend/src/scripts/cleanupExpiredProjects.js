import './../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { cleanupExpiredProjects } from '../services/cleanup.service.js';

const run = async () => {
  await connectDB();

  try {
    const summary = await cleanupExpiredProjects();
    console.log(
      `[cleanup:projects] processed=${summary.processed} purged=${summary.purged} failed=${summary.failed} assets=${summary.cloudinaryAssetsDeleted}`
    );
    if (summary.errors.length > 0) {
      console.error('[cleanup:projects] errors:', JSON.stringify(summary.errors));
      process.exitCode = 1;
    }
  } finally {
    await disconnectDB();
  }
};

run().catch((err) => {
  console.error('[cleanup:projects] fatal error:', err?.message || err);
  process.exit(1);
});
