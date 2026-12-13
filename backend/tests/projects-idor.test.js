import './helpers/testEnv.js';
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import cloudinary from '../src/config/cloudinary.js';
import { cleanupExpiredProjects } from '../src/services/cleanup.service.js';
import { createMockDb, signAuthCookie, startTestServer } from './helpers/mockStore.js';

describe('Integration: IDOR Isolation & 30-Day Soft-Delete Retention (DEC-06)', () => {
  let server;
  let db;
  let userA;
  let userB;
  let userBProject;
  let userBVersion;

  before(async () => {
    server = await startTestServer(app);
  });

  after(async () => {
    await server.close();
  });

  beforeEach(() => {
    db = createMockDb();
    userA = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'g-a',
      email: 'a@magiccue.test',
      name: 'User A',
      role: 'user',
      status: 'active',
    };
    userB = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'g-b',
      email: 'b@magiccue.test',
      name: 'User B',
      role: 'user',
      status: 'active',
    };

    const projectId = new mongoose.Types.ObjectId();
    const imageId = new mongoose.Types.ObjectId();
    const versionId = new mongoose.Types.ObjectId();

    userBProject = {
      _id: projectId,
      userId: userB._id,
      name: 'User B Secret Project',
      originalImageId: imageId,
      activeVersionId: versionId,
      versionCount: 1,
      status: 'active',
      deletedAt: null,
      purgeAfter: null,
    };

    userBVersion = {
      _id: versionId,
      userId: userB._id,
      projectId,
      versionNumber: 1,
      label: 'Original',
      isOriginal: true,
      cloudinaryPublicId: `magiccue/users/${userB._id}/originals/orig1`,
      cloudinaryUrl: 'https://res.cloudinary.com/test-cloud/image/upload/v1/orig1.png',
      format: 'png',
      width: 800,
      height: 600,
      fileSizeBytes: 12000,
    };

    db.collections.users.push(userA, userB);
    db.collections.plans.push({
      _id: new mongoose.Types.ObjectId(),
      code: 'free',
      name: 'Free',
      isActive: true,
      quotas: {
        monthlyAiCredits: 5,
        monthlyStandardOps: 50,
        maxUploadSizeBytes: 5 * 1024 * 1024,
        maxProjects: 10,
        maxStorageBytes: 100 * 1024 * 1024,
      },
    });
    db.collections.projects.push(userBProject);
    db.collections.images.push({
      _id: imageId,
      userId: userB._id,
      projectId,
      isOriginal: true,
      cloudinaryPublicId: userBVersion.cloudinaryPublicId,
      cloudinaryUrl: userBVersion.cloudinaryUrl,
      format: 'png',
      width: 800,
      height: 600,
      fileSizeBytes: 12000,
    });
    db.collections.imageVersions.push(userBVersion);
  });

  afterEach(() => {
    db.restore();
  });

  it('returns 404 when User A attempts to read, update, delete, restore, transform, or download User B project', async () => {
    const cookieA = signAuthCookie(userA);
    const pid = userBProject._id.toString();
    const vid = userBVersion._id.toString();

    const getRes = await server.request(`/api/v1/projects/${pid}`, { cookie: cookieA });
    assert.equal(getRes.status, 404);

    const patchRes = await server.request(`/api/v1/projects/${pid}`, {
      method: 'PATCH',
      cookie: cookieA,
      body: { name: 'Stolen' },
    });
    assert.equal(patchRes.status, 404);

    const delRes = await server.request(`/api/v1/projects/${pid}`, {
      method: 'DELETE',
      cookie: cookieA,
    });
    assert.equal(delRes.status, 404);

    const restoreRes = await server.request(`/api/v1/projects/${pid}/restore`, {
      method: 'POST',
      cookie: cookieA,
    });
    assert.equal(restoreRes.status, 404);

    const transformRes = await server.request(`/api/v1/images/${pid}/resize`, {
      method: 'POST',
      cookie: cookieA,
      body: { width: 400, height: 300 },
    });
    assert.equal(transformRes.status, 404);

    const downloadRes = await server.request(`/api/v1/images/${pid}/versions/${vid}/download`, {
      cookie: cookieA,
    });
    assert.equal(downloadRes.status, 404);
  });

  it('soft-deletes project with 30-day purgeAfter, hides from active list, and restores within grace period', async () => {
    const cookieB = signAuthCookie(userB);
    const pid = userBProject._id.toString();

    const delRes = await server.request(`/api/v1/projects/${pid}`, {
      method: 'DELETE',
      cookie: cookieB,
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.data.project.status, 'deleted');
    assert.ok(delRes.data.data.project.deletedAt);
    assert.ok(delRes.data.data.project.purgeAfter);

    const diffDays =
      (new Date(delRes.data.data.project.purgeAfter).getTime() -
        new Date(delRes.data.data.project.deletedAt).getTime()) /
      (24 * 60 * 60 * 1000);
    assert.ok(Math.abs(diffDays - 30) < 0.01);

    const listRes = await server.request('/api/v1/projects', { cookie: cookieB });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.data.items.length, 0);

    const restoreRes = await server.request(`/api/v1/projects/${pid}/restore`, {
      method: 'POST',
      cookie: cookieB,
    });
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.data.data.project.status, 'active');
    assert.equal(restoreRes.data.data.project.deletedAt, null);
    assert.equal(restoreRes.data.data.project.purgeAfter, null);
  });

  it('cleanupExpiredProjects purges expired soft-deleted projects and deletes Cloudinary assets', async () => {
    const deleteResourcesMock = mock.method(cloudinary.api, 'delete_resources', async (ids) => ({
      deleted: Object.fromEntries(ids.map((id) => [id, 'deleted'])),
    }));

    // Mark userBProject as expired past its 30-day purgeAfter
    const projectInDb = db.collections.projects[0];
    projectInDb.status = 'deleted';
    projectInDb.deletedAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    projectInDb.purgeAfter = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);

    const summary = await cleanupExpiredProjects({ now: new Date() });
    assert.equal(summary.processed, 1);
    assert.equal(summary.purged, 1);
    assert.equal(summary.failed, 0);
    assert.equal(summary.cloudinaryAssetsDeleted, 1);
    assert.equal(deleteResourcesMock.mock.callCount(), 1);
    assert.equal(db.collections.projects.length, 0);
    assert.equal(db.collections.images.length, 0);
    assert.equal(db.collections.imageVersions.length, 0);
  });
});
