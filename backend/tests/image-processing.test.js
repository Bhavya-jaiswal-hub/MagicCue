import './helpers/testEnv.js';
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import { Writable } from 'node:stream';
import mongoose from 'mongoose';
import app from '../src/app.js';
import cloudinary from '../src/config/cloudinary.js';
import env from '../src/config/env.js';
import { getCurrentPeriodKey } from '../src/services/quota.service.js';
import { createMockDb, signAuthCookie, startTestServer } from './helpers/mockStore.js';

const FAKE_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('Integration: Image Processing & Non-Destructive Versioning', () => {
  let server;
  let db;
  let user;
  let project;
  let v1;
  let originalFetch;
  let clearBackdropShouldFail;

  before(async () => {
    server = await startTestServer(app);
  });

  after(async () => {
    await server.close();
  });

  beforeEach(() => {
    db = createMockDb();
    clearBackdropShouldFail = false;

    user = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'g-img-user',
      email: 'img@magiccue.test',
      name: 'Image User',
      role: 'user',
      status: 'active',
    };

    const projectId = new mongoose.Types.ObjectId();
    const originalImageId = new mongoose.Types.ObjectId();
    const v1Id = new mongoose.Types.ObjectId();

    project = {
      _id: projectId,
      userId: user._id,
      name: 'Studio Portrait',
      originalImageId,
      activeVersionId: v1Id,
      versionCount: 1,
      status: 'active',
    };

    v1 = {
      _id: v1Id,
      userId: user._id,
      projectId,
      versionNumber: 1,
      label: 'Original',
      isOriginal: true,
      cloudinaryPublicId: `magiccue/users/${user._id}/originals/v1`,
      cloudinaryUrl: 'https://res.cloudinary.com/test-cloud/image/upload/v1/orig.png',
      format: 'png',
      width: 1200,
      height: 800,
      fileSizeBytes: 24000,
    };

    db.collections.users.push(user);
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
    db.collections.usageRecords.push({
      _id: new mongoose.Types.ObjectId(),
      userId: user._id,
      periodKey: getCurrentPeriodKey(),
      aiCreditsUsed: 0,
      aiCreditsLimit: 5,
      standardOpsUsed: 0,
      standardOpsLimit: 50,
      storageUsedBytes: 24000,
      storageLimitBytes: 100 * 1024 * 1024,
    });
    db.collections.projects.push(project);
    db.collections.images.push({
      _id: originalImageId,
      userId: user._id,
      projectId,
      isOriginal: true,
      cloudinaryPublicId: v1.cloudinaryPublicId,
      cloudinaryUrl: v1.cloudinaryUrl,
      format: 'png',
      width: 1200,
      height: 800,
      fileSizeBytes: 24000,
    });
    db.collections.imageVersions.push(v1);

    let uploadCounter = 1;
    mock.method(cloudinary.uploader, 'upload_stream', (options, cb) => {
      const chunks = [];
      return new Writable({
        write(chunk, _enc, next) {
          chunks.push(chunk);
          next();
        },
        final(next) {
          uploadCounter += 1;
          cb(null, {
            public_id: `${options.folder}/ver_${uploadCounter}`,
            secure_url: `https://res.cloudinary.com/test-cloud/image/upload/v${uploadCounter}/ver_${uploadCounter}.png`,
            format: options.format || 'png',
            width: 1200,
            height: 800,
            bytes: Buffer.concat(chunks).length || 16000,
          });
          next();
        },
      });
    });

    mock.method(cloudinary.uploader, 'upload', async (_sourceUrl, options) => {
      uploadCounter += 1;
      const fmt = options.format || 'png';
      const resizeTx = (options.transformation || []).find((t) => t.width && t.height);
      return {
        public_id: `${options.folder}/ver_${uploadCounter}`,
        secure_url: `https://res.cloudinary.com/test-cloud/image/upload/v${uploadCounter}/ver_${uploadCounter}.${fmt}`,
        format: fmt,
        width: resizeTx ? resizeTx.width : 1200,
        height: resizeTx ? resizeTx.height : 800,
        bytes: 15000,
      };
    });

    originalFetch = globalThis.fetch;
    mock.method(globalThis, 'fetch', async (url, init) => {
      const urlStr = String(url);
      if (urlStr.startsWith('https://res.cloudinary.com/')) {
        return new Response(FAKE_PNG_BYTES, {
          status: 200,
          headers: { 'Content-Type': 'image/png' },
        });
      }
      if (urlStr === env.CLEARBACKDROP_API_URL) {
        if (clearBackdropShouldFail) {
          return new Response('Upstream AI service error', { status: 502 });
        }
        return new Response(FAKE_PNG_BYTES, {
          status: 200,
          headers: { 'Content-Type': 'image/png' },
        });
      }
      return originalFetch(url, init);
    });
  });

  afterEach(() => {
    db.restore();
  });

  it('keeps v1 immutable across all 5 tools and creates v2..v6 non-destructively', async () => {
    const cookie = signAuthCookie(user);
    const pid = project._id.toString();

    const r1 = await server.request(`/api/v1/images/${pid}/remove-background`, {
      method: 'POST',
      cookie,
      body: {},
    });
    assert.equal(r1.status, 201);
    assert.equal(r1.data.data.version.versionNumber, 2);
    assert.equal(r1.data.data.usage.aiCreditsUsed, 1);

    const r2 = await server.request(`/api/v1/images/${pid}/resize`, {
      method: 'POST',
      cookie,
      body: { width: 640, height: 480, maintainAspectRatio: true, fitMode: 'fit' },
    });
    assert.equal(r2.status, 201);
    assert.equal(r2.data.data.version.versionNumber, 3);
    assert.equal(r2.data.data.version.width, 640);

    const r3 = await server.request(`/api/v1/images/${pid}/compress`, {
      method: 'POST',
      cookie,
      body: { mode: 'custom', quality: 75 },
    });
    assert.equal(r3.status, 201);
    assert.equal(r3.data.data.version.versionNumber, 4);

    const r4 = await server.request(`/api/v1/images/${pid}/filter`, {
      method: 'POST',
      cookie,
      body: { preset: 'crisp', adjustments: { brightness: 110, contrast: 105, saturation: 100, blur: 0 } },
    });
    assert.equal(r4.status, 201);
    assert.equal(r4.data.data.version.versionNumber, 5);

    const r5 = await server.request(`/api/v1/images/${pid}/convert`, {
      method: 'POST',
      cookie,
      body: { targetFormat: 'webp' },
    });
    assert.equal(r5.status, 201);
    assert.equal(r5.data.data.version.versionNumber, 6);
    assert.equal(r5.data.data.version.format, 'webp');

    // Verify v1 original remained 100% immutable
    const storedV1 = db.collections.imageVersions.find((v) => v.versionNumber === 1);
    assert.equal(storedV1.isOriginal, true);
    assert.equal(storedV1.cloudinaryUrl, v1.cloudinaryUrl);
    assert.equal(storedV1.width, 1200);
    assert.equal(storedV1.height, 800);
    assert.equal(db.collections.imageVersions.length, 6);
  });

  it('charges 0 AI credits and logs failed ImageOperation when ClearBackdrop returns 502', async () => {
    clearBackdropShouldFail = true;
    const cookie = signAuthCookie(user);
    const pid = project._id.toString();

    const res = await server.request(`/api/v1/images/${pid}/remove-background`, {
      method: 'POST',
      cookie,
      body: {},
    });

    assert.equal(res.status, 502);
    assert.equal(db.collections.usageRecords[0].aiCreditsUsed, 0);
    assert.equal(db.collections.imageOperations.length, 1);
    assert.equal(db.collections.imageOperations[0].status, 'failed');
    assert.equal(db.collections.imageOperations[0].creditsCharged, 0);
    assert.equal(db.collections.imageVersions.length, 1);
  });

  it('POST /api/v1/projects/:projectId/versions/:versionId/restore creates vN+1 without destroying history (DISC-05)', async () => {
    const cookie = signAuthCookie(user);
    const pid = project._id.toString();

    const resizeRes = await server.request(`/api/v1/images/${pid}/resize`, {
      method: 'POST',
      cookie,
      body: { width: 500, height: 500, maintainAspectRatio: true, fitMode: 'fit' },
    });
    assert.equal(resizeRes.status, 201);
    assert.equal(resizeRes.data.data.version.versionNumber, 2);

    const restoreRes = await server.request(
      `/api/v1/projects/${pid}/versions/${v1._id.toString()}/restore`,
      {
        method: 'POST',
        cookie,
      }
    );

    assert.equal(restoreRes.status, 201);
    assert.equal(restoreRes.data.data.version.versionNumber, 3);
    assert.equal(restoreRes.data.data.version.label, 'Restored from v1');
    assert.equal(restoreRes.data.data.version.cloudinaryUrl, v1.cloudinaryUrl);
    assert.equal(db.collections.imageVersions.length, 3);
  });
});
