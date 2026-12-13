import http from 'node:http';
import { mock } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import env from '../../src/config/env.js';
import { AUTH_COOKIE_NAME } from '../../src/middlewares/auth.middleware.js';
import {
  Image,
  ImageOperation,
  ImageVersion,
  Notification,
  Payment,
  Plan,
  Project,
  Subscription,
  UsageRecord,
  User,
} from '../../src/models/index.js';

const toKey = (val) => (val == null ? val : String(val));

const clone = (doc) => {
  if (!doc) return doc;
  if (typeof doc.toObject === 'function') return doc.toObject();
  return structuredClone(doc);
};

const matchesFilter = (doc, filter = {}) => {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$expr') continue;
    const val = doc[key];
    if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date) && !(cond instanceof mongoose.Types.ObjectId)) {
      if ('$ne' in cond && toKey(val) === toKey(cond.$ne)) return false;
      if ('$in' in cond && !cond.$in.some((item) => toKey(item) === toKey(val))) return false;
      if ('$lte' in cond) {
        if (val == null) return false;
        if (new Date(val).getTime() > new Date(cond.$lte).getTime()) return false;
      }
      if ('$gte' in cond) {
        if (val == null) return false;
        if (new Date(val).getTime() < new Date(cond.$gte).getTime()) return false;
      }
      if ('$regex' in cond) {
        const flags = cond.$options || '';
        const re = new RegExp(cond.$regex, flags);
        if (!re.test(String(val || ''))) return false;
      }
    } else if (toKey(val) !== toKey(cond)) {
      return false;
    }
  }
  return true;
};

const applySort = (items, sortSpec = {}) => {
  const entries = Object.entries(sortSpec);
  if (entries.length === 0) return items;
  return [...items].sort((a, b) => {
    for (const [field, dir] of entries) {
      const av = a[field] instanceof Date ? a[field].getTime() : a[field];
      const bv = b[field] instanceof Date ? b[field].getTime() : b[field];
      if (av < bv) return dir < 0 ? 1 : -1;
      if (av > bv) return dir < 0 ? -1 : 1;
    }
    return 0;
  });
};

const makeQuery = (resolver) => {
  let sortSpec = null;
  let skipCount = 0;
  let limitCount = null;
  const populates = [];

  const q = {
    select() {
      return q;
    },
    sort(spec) {
      sortSpec = spec;
      return q;
    },
    skip(n) {
      skipCount = n;
      return q;
    },
    limit(n) {
      limitCount = n;
      return q;
    },
    populate(arg) {
      populates.push(arg);
      return q;
    },
    lean() {
      return q;
    },
    then(resolve, reject) {
      return Promise.resolve()
        .then(() => resolver({ sortSpec, skipCount, limitCount, populates }))
        .then(resolve, reject);
    },
  };
  return q;
};

/**
 * Create an isolated in-memory store and attach mock.method stubs onto Mongoose models.
 * Call restore() in afterEach/after.
 */
export const createMockDb = () => {
  const collections = {
    users: [],
    plans: [],
    projects: [],
    images: [],
    imageVersions: [],
    imageOperations: [],
    subscriptions: [],
    payments: [],
    usageRecords: [],
    notifications: [],
  };

  const attachSave = (arr, raw) => {
    const doc = {
      _id: raw._id || new mongoose.Types.ObjectId(),
      createdAt: raw.createdAt || new Date(),
      updatedAt: raw.updatedAt || new Date(),
      ...raw,
    };
    const wrap = (target) => ({
      ...target,
      async save() {
        this.updatedAt = new Date();
        const idx = arr.findIndex((item) => toKey(item._id) === toKey(this._id));
        const copy = { ...this };
        delete copy.save;
        delete copy.toObject;
        if (idx >= 0) {
          arr[idx] = copy;
        } else {
          arr.push(copy);
        }
        return wrap(copy);
      },
      toObject() {
        const copy = { ...this };
        delete copy.save;
        delete copy.toObject;
        return copy;
      },
    });
    const idx = arr.findIndex((item) => toKey(item._id) === toKey(doc._id));
    if (idx === -1) {
      arr.push(doc);
    }
    return wrap(doc);
  };

  const resolvePopulate = (doc, populates) => {
    if (!doc || populates.length === 0) return doc;
    const out = { ...doc };
    for (const p of populates) {
      const path = typeof p === 'string' ? p : p.path;
      if (path === 'planId' && out.planId) {
        const plan = collections.plans.find((pl) => toKey(pl._id) === toKey(out.planId));
        if (plan) out.planId = clone(plan);
      }
      if (path === 'activeVersionId' && out.activeVersionId) {
        const ver = collections.imageVersions.find(
          (v) => toKey(v._id) === toKey(out.activeVersionId)
        );
        if (ver) out.activeVersionId = clone(ver);
      }
      if (path === 'originalImageId' && out.originalImageId) {
        const img = collections.images.find((i) => toKey(i._id) === toKey(out.originalImageId));
        if (img) out.originalImageId = clone(img);
      }
    }
    return out;
  };

  const stubModel = (Model, arr) => {
    mock.method(Model, 'findById', (id) =>
      makeQuery(({ populates }) => {
        const found = arr.find((d) => toKey(d._id) === toKey(id));
        return found ? resolvePopulate(attachSave(arr, found), populates) : null;
      })
    );

    mock.method(Model, 'findOne', (filter = {}) =>
      makeQuery(({ sortSpec, populates }) => {
        let matches = arr.filter((d) => matchesFilter(d, filter));
        if (sortSpec) matches = applySort(matches, sortSpec);
        const found = matches[0];
        return found ? resolvePopulate(attachSave(arr, found), populates) : null;
      })
    );

    mock.method(Model, 'find', (filter = {}) =>
      makeQuery(({ sortSpec, skipCount, limitCount, populates }) => {
        let matches = arr.filter((d) => matchesFilter(d, filter));
        if (sortSpec) matches = applySort(matches, sortSpec);
        if (skipCount) matches = matches.slice(skipCount);
        if (limitCount != null) matches = matches.slice(0, limitCount);
        return matches.map((d) => resolvePopulate(clone(d), populates));
      })
    );

    mock.method(Model, 'countDocuments', async (filter = {}) => {
      return arr.filter((d) => matchesFilter(d, filter)).length;
    });

    mock.method(Model, 'exists', async (filter = {}) => {
      const found = arr.find((d) => matchesFilter(d, filter));
      return found ? { _id: found._id } : null;
    });

    mock.method(Model, 'create', async (payload) => {
      return attachSave(arr, payload);
    });

    mock.method(Model, 'distinct', async (field, filter = {}) => {
      const seen = new Set();
      const out = [];
      for (const d of arr) {
        if (matchesFilter(d, filter)) {
          const val = d[field];
          if (!seen.has(toKey(val))) {
            seen.add(toKey(val));
            out.push(val);
          }
        }
      }
      return out;
    });

    mock.method(Model, 'aggregate', async () => []);

    mock.method(Model, 'updateMany', async (filter = {}, update = {}) => {
      let modifiedCount = 0;
      for (const d of arr) {
        if (matchesFilter(d, filter)) {
          if (update.$set) Object.assign(d, update.$set);
          d.updatedAt = new Date();
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
    });

    mock.method(Model, 'deleteOne', async (filter = {}) => {
      const idx = arr.findIndex((d) => matchesFilter(d, filter));
      if (idx >= 0) {
        arr.splice(idx, 1);
        return { deletedCount: 1 };
      }
      return { deletedCount: 0 };
    });

    mock.method(Model, 'deleteMany', async (filter = {}) => {
      let deletedCount = 0;
      for (let i = arr.length - 1; i >= 0; i -= 1) {
        if (matchesFilter(arr[i], filter)) {
          arr.splice(i, 1);
          deletedCount += 1;
        }
      }
      return { deletedCount };
    });

    mock.method(Model, 'findOneAndUpdate', (filter = {}, update = {}, options = {}) =>
      makeQuery(({ populates }) => {
        let doc = arr.find((d) => {
          if (!matchesFilter(d, filter)) return false;
          // Enforce atomic $expr quota checks for UsageRecord
          if (filter.$expr?.$lte) {
            const [addExpr, limitField] = filter.$expr.$lte;
            if (addExpr?.$add) {
              const [fieldRef, delta] = addExpr.$add;
              const usedKey = String(fieldRef).replace('$', '');
              const limitKey = String(limitField).replace('$', '');
              if ((d[usedKey] || 0) + delta > (d[limitKey] || 0)) {
                return false;
              }
            }
          }
          return true;
        });

        if (!doc && options.upsert) {
          doc = {
            _id: new mongoose.Types.ObjectId(),
            createdAt: new Date(),
            updatedAt: new Date(),
            ...filter,
            ...(update.$setOnInsert || {}),
          };
          arr.push(doc);
        }

        if (!doc) return null;

        if (update.$set) Object.assign(doc, update.$set);
        if (update.$inc) {
          for (const [k, v] of Object.entries(update.$inc)) {
            doc[k] = (doc[k] || 0) + v;
          }
        }
        doc.updatedAt = new Date();

        return resolvePopulate(attachSave(arr, doc), populates);
      })
    );
  };

  stubModel(User, collections.users);
  stubModel(Plan, collections.plans);
  stubModel(Project, collections.projects);
  stubModel(Image, collections.images);
  stubModel(ImageVersion, collections.imageVersions);
  stubModel(ImageOperation, collections.imageOperations);
  stubModel(Subscription, collections.subscriptions);
  stubModel(Payment, collections.payments);
  stubModel(UsageRecord, collections.usageRecords);
  stubModel(Notification, collections.notifications);

  return {
    collections,
    restore: () => mock.restoreAll(),
  };
};

export const signAuthCookie = (user) => {
  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role || 'user' },
    env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
  return `${AUTH_COOKIE_NAME}=${token}`;
};

export const startTestServer = async (app) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const request = async (
    path,
    { method = 'GET', body, cookie, origin = env.CLIENT_URL, headers = {}, rawBody } = {}
  ) => {
    const reqHeaders = { ...headers };
    if (cookie) reqHeaders.Cookie = cookie;
    if (origin !== null && method !== 'GET' && method !== 'HEAD') {
      reqHeaders.Origin = origin;
    }

    let payload;
    if (rawBody !== undefined) {
      payload = rawBody;
      if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
    } else if (body !== undefined) {
      payload = JSON.stringify(body);
      reqHeaders['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: reqHeaders,
      body: payload,
    });

    const contentType = res.headers.get('content-type') || '';
    let data = null;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = Buffer.from(await res.arrayBuffer());
    }

    return { status: res.status, headers: res.headers, data };
  };

  const close = () => new Promise((resolve) => server.close(resolve));
  return { baseUrl, request, close };
};
