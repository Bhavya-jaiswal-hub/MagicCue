import './helpers/testEnv.js';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import cloudinary from '../src/config/cloudinary.js';
import env from '../src/config/env.js';
import { getCurrentPeriodKey, incrementAiCredits } from '../src/services/quota.service.js';
import { createMockDb, signAuthCookie, startTestServer } from './helpers/mockStore.js';

describe('Integration: Razorpay Payments, Atomic Quotas & Rate Limiting', () => {
  let server;
  let db;
  let user;
  let proPlan;
  let pendingPayment;
  let project;

  before(async () => {
    server = await startTestServer(app);
  });

  after(async () => {
    await server.close();
  });

  beforeEach(() => {
    db = createMockDb();

    user = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'g-pay-user',
      email: 'pay@magiccue.test',
      name: 'Pay User',
      role: 'user',
      status: 'active',
    };

    proPlan = {
      _id: new mongoose.Types.ObjectId(),
      code: 'pro',
      name: 'Pro Monthly',
      currency: 'INR',
      priceAmount: 49900,
      billingCycle: 'monthly',
      isActive: true,
      quotas: {
        monthlyAiCredits: 100,
        monthlyStandardOps: 1000,
        maxUploadSizeBytes: 25 * 1024 * 1024,
        maxProjects: 100,
        maxStorageBytes: 1024 * 1024 * 1024,
      },
    };

    pendingPayment = {
      _id: new mongoose.Types.ObjectId(),
      userId: user._id,
      planId: proPlan._id,
      razorpayOrderId: 'order_test_999',
      amount: 49900,
      currency: 'INR',
      status: 'pending',
    };

    const projectId = new mongoose.Types.ObjectId();
    const versionId = new mongoose.Types.ObjectId();
    project = {
      _id: projectId,
      userId: user._id,
      name: 'Quota Project',
      originalImageId: new mongoose.Types.ObjectId(),
      activeVersionId: versionId,
      versionCount: 1,
      status: 'active',
    };

    db.collections.users.push(user);
    db.collections.plans.push(proPlan);
    db.collections.payments.push(pendingPayment);
    db.collections.projects.push(project);
    db.collections.imageVersions.push({
      _id: versionId,
      userId: user._id,
      projectId,
      versionNumber: 1,
      label: 'Original',
      isOriginal: true,
      cloudinaryPublicId: `magiccue/users/${user._id}/originals/q1`,
      cloudinaryUrl: 'https://res.cloudinary.com/test-cloud/image/upload/v1/q1.png',
      format: 'png',
      width: 800,
      height: 600,
      fileSizeBytes: 10000,
    });
    db.collections.usageRecords.push({
      _id: new mongoose.Types.ObjectId(),
      userId: user._id,
      periodKey: getCurrentPeriodKey(),
      aiCreditsUsed: 0,
      aiCreditsLimit: 5,
      standardOpsUsed: 0,
      standardOpsLimit: 50,
      storageUsedBytes: 10000,
      storageLimitBytes: 100 * 1024 * 1024,
    });
  });

  afterEach(() => {
    db.restore();
  });

  it('rejects tampered Razorpay signature with 400 INVALID_PAYMENT_SIGNATURE', async () => {
    const cookie = signAuthCookie(user);
    const res = await server.request('/api/v1/payments/verify', {
      method: 'POST',
      cookie,
      body: {
        razorpay_order_id: 'order_test_999',
        razorpay_payment_id: 'pay_test_111',
        razorpay_signature: '0'.repeat(64),
      },
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.error.code, 'INVALID_PAYMENT_SIGNATURE');
    assert.equal(db.collections.payments[0].status, 'failed');
    assert.equal(db.collections.subscriptions.length, 0);
  });

  it('verifies valid signature and handles duplicate /verify + /webhook idempotently', async () => {
    const cookie = signAuthCookie(user);
    const paymentId = 'pay_test_valid_1';
    const validSig = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`order_test_999|${paymentId}`)
      .digest('hex');

    // 1. First /verify activates subscription & updates limits
    const verify1 = await server.request('/api/v1/payments/verify', {
      method: 'POST',
      cookie,
      body: {
        razorpay_order_id: 'order_test_999',
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      },
    });
    assert.equal(verify1.status, 200);
    assert.equal(verify1.data.data.alreadyCaptured, false);
    assert.equal(verify1.data.data.usage.aiCreditsLimit, 100);
    assert.equal(db.collections.subscriptions.length, 1);

    // 2. Duplicate /verify is idempotent
    const verify2 = await server.request('/api/v1/payments/verify', {
      method: 'POST',
      cookie,
      body: {
        razorpay_order_id: 'order_test_999',
        razorpay_payment_id: paymentId,
        razorpay_signature: validSig,
      },
    });
    assert.equal(verify2.status, 200);
    assert.equal(verify2.data.data.alreadyCaptured, true);
    assert.equal(db.collections.subscriptions.length, 1);

    // 3. Subsequent /webhook payment.captured with valid raw-body HMAC is also idempotent
    const webhookPayload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: paymentId, order_id: 'order_test_999' } } },
    });
    const webhookSig = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(webhookPayload)
      .digest('hex');

    const webhookRes = await server.request('/api/v1/payments/webhook', {
      method: 'POST',
      origin: null,
      headers: { 'x-razorpay-signature': webhookSig },
      rawBody: webhookPayload,
    });
    assert.equal(webhookRes.status, 200);
    assert.equal(webhookRes.data.data.received, true);
    assert.equal(db.collections.subscriptions.length, 1);
  });

  it('returns 402 QUOTA_EXCEEDED with upgradeUrl when 0 AI credits remain', async () => {
    db.collections.usageRecords[0].aiCreditsUsed = 5;
    const cookie = signAuthCookie(user);

    const res = await server.request(`/api/v1/images/${project._id}/remove-background`, {
      method: 'POST',
      cookie,
      body: {},
    });

    assert.equal(res.status, 402);
    assert.equal(res.data.error.code, 'QUOTA_EXCEEDED');
    assert.equal(res.data.error.upgradeUrl, '/pricing');
  });

  it('prevents concurrent credit increments from exceeding aiCreditsLimit', async () => {
    db.collections.usageRecords[0].aiCreditsUsed = 4;
    db.collections.usageRecords[0].aiCreditsLimit = 5;
    const periodKey = getCurrentPeriodKey();

    const results = await Promise.allSettled([
      incrementAiCredits(user._id, periodKey, 1),
      incrementAiCredits(user._id, periodKey, 1),
      incrementAiCredits(user._id, periodKey, 1),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 2);
    assert.equal(db.collections.usageRecords[0].aiCreditsUsed, 5);
  });

  it('enforces express-rate-limit (429) on image processing routes (30 req/min/user)', async () => {
    const cookie = signAuthCookie(user);
    mock.method(cloudinary.uploader, 'upload', async () => ({
      public_id: 'magiccue/users/test/versions/r1',
      secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/r1.png',
      format: 'png',
      width: 400,
      height: 300,
      bytes: 5000,
    }));

    let lastStatus = 201;
    let lastCode = null;
    for (let i = 0; i < 31; i += 1) {
      const res = await server.request(`/api/v1/images/${project._id}/resize`, {
        method: 'POST',
        cookie,
        body: { width: 400, height: 300 },
      });
      lastStatus = res.status;
      lastCode = res.data?.error?.code;
    }

    assert.equal(lastStatus, 429);
    assert.equal(lastCode, 'RATE_LIMIT_EXCEEDED');
  });
});
