import './helpers/testEnv.js';
import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { createMockDb, signAuthCookie, startTestServer } from './helpers/mockStore.js';

describe('Integration: Auth, CSRF & Admin RBAC', () => {
  let server;
  let db;
  let regularUser;
  let suspendedUser;
  let adminUser;

  before(async () => {
    server = await startTestServer(app);
  });

  after(async () => {
    await server.close();
  });

  beforeEach(async () => {
    db = createMockDb();
    regularUser = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'g-user-1',
      email: 'user@magiccue.test',
      name: 'Regular User',
      role: 'user',
      status: 'active',
      preferences: {
        defaultCanvasBg: 'checkerboard',
        defaultExportFormat: 'png',
        autoSaveProjects: true,
        preserveExif: false,
      },
    };
    suspendedUser = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'g-suspended-1',
      email: 'suspended@magiccue.test',
      name: 'Suspended User',
      role: 'user',
      status: 'suspended',
      preferences: {},
    };
    adminUser = {
      _id: new mongoose.Types.ObjectId(),
      googleId: 'g-admin-1',
      email: 'admin@magiccue.test',
      name: 'Admin User',
      role: 'admin',
      status: 'active',
      preferences: {},
    };

    db.collections.users.push(regularUser, suspendedUser, adminUser);
  });

  afterEach(() => {
    db.restore();
  });

  it('returns 401 for unauthenticated requests to protected routes', async () => {
    const routes = [
      { path: '/api/v1/auth/me', method: 'GET' },
      { path: '/api/v1/projects', method: 'GET' },
      { path: '/api/v1/users/me/usage', method: 'GET' },
      { path: '/api/v1/admin/metrics', method: 'GET' },
    ];

    for (const r of routes) {
      const res = await server.request(r.path, { method: r.method });
      assert.equal(res.status, 401, `${r.method} ${r.path} should return 401`);
      assert.equal(res.data.error.code, 'UNAUTHORIZED');
    }
  });

  it('blocks state-changing requests with invalid CSRF Origin with 403 CSRF_FORBIDDEN', async () => {
    const cookie = signAuthCookie(regularUser);
    const res = await server.request('/api/v1/users/me', {
      method: 'PATCH',
      cookie,
      origin: 'https://evil-attacker.example.com',
      body: { name: 'Hacked Name' },
    });

    assert.equal(res.status, 403);
    assert.equal(res.data.error.code, 'CSRF_FORBIDDEN');
  });

  it('blocks suspended users with 403 ACCOUNT_SUSPENDED', async () => {
    const cookie = signAuthCookie(suspendedUser);
    const res = await server.request('/api/v1/auth/me', { cookie });

    assert.equal(res.status, 403);
    assert.equal(res.data.error.code, 'ACCOUNT_SUSPENDED');
  });

  it('returns 403 for standard user on /api/v1/admin/* and 200 for admin', async () => {
    const userCookie = signAuthCookie(regularUser);
    const adminCookie = signAuthCookie(adminUser);

    const denied = await server.request('/api/v1/admin/metrics', { cookie: userCookie });
    assert.equal(denied.status, 403);
    assert.equal(denied.data.error.code, 'FORBIDDEN');

    const allowed = await server.request('/api/v1/admin/metrics', { cookie: adminCookie });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.data.success, true);
    assert.ok(allowed.data.data.metrics);
  });

  it('rejects admin self-suspension with 400 SELF_SUSPENSION_FORBIDDEN', async () => {
    const adminCookie = signAuthCookie(adminUser);
    const res = await server.request(`/api/v1/admin/users/${adminUser._id}/status`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { status: 'suspended' },
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.error.code, 'SELF_SUSPENSION_FORBIDDEN');
  });

  it('PATCH /api/v1/users/me updates name/preferences but cannot modify email or role', async () => {
    const userCookie = signAuthCookie(regularUser);
    const res = await server.request('/api/v1/users/me', {
      method: 'PATCH',
      cookie: userCookie,
      body: {
        name: 'Updated Name',
        email: 'hacked@magiccue.test',
        role: 'admin',
        status: 'suspended',
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.data.user.name, 'Updated Name');
    assert.equal(res.data.data.user.email, 'user@magiccue.test');
    assert.equal(res.data.data.user.role, 'user');
    assert.equal(res.data.data.user.status, 'active');
  });
});
