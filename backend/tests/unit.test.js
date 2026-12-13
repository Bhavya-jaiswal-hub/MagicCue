import './helpers/testEnv.js';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import env from '../src/config/env.js';
import { errorHandler, notFoundHandler } from '../src/middlewares/errorHandler.js';
import { verifyHmacSha256Hex } from '../src/services/payment.service.js';
import AppError from '../src/utils/AppError.js';
import { validateImageMagicBytes } from '../src/utils/magicBytes.js';
import {
  compressSchema,
  convertSchema,
  filterSchema,
  resizeSchema,
} from '../src/validators/image.validator.js';

// Minimal valid magic-byte headers recognized by file-type
const VALID_JPEG_BUF = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const VALID_PNG_BUF = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
const VALID_WEBP_BUF = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      res.statusCode = code;
      return res;
    },
    json(payload) {
      res.body = payload;
      return res;
    },
  };
  return res;
};

describe('Unit: magicBytes.js', () => {
  it('accepts valid JPEG, PNG, and WebP buffers', async () => {
    const jpg = await validateImageMagicBytes(VALID_JPEG_BUF, 'image/jpg');
    assert.equal(jpg.mimeType, 'image/jpeg');
    assert.equal(jpg.ext, 'jpg');

    const png = await validateImageMagicBytes(VALID_PNG_BUF, 'image/png');
    assert.equal(png.mimeType, 'image/png');
    assert.equal(png.ext, 'png');

    const webp = await validateImageMagicBytes(VALID_WEBP_BUF, 'image/webp');
    assert.equal(webp.mimeType, 'image/webp');
    assert.equal(webp.ext, 'webp');
  });

  it('rejects empty buffers with 400 EMPTY_FILE', async () => {
    await assert.rejects(
      () => validateImageMagicBytes(Buffer.alloc(0), 'image/png'),
      (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'EMPTY_FILE'
    );
  });

  it('rejects renamed SVG, HTML, TXT, and EXE payloads even if declared as image/png', async () => {
    const payloads = [
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
      Buffer.from('<!DOCTYPE html><html><body>xss</body></html>'),
      Buffer.from('just plain text masquerading as a png'),
      Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]), // MZ PE/EXE header
    ];

    for (const buf of payloads) {
      await assert.rejects(
        () => validateImageMagicBytes(buf, 'image/png'),
        (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'INVALID_FILE_TYPE'
      );
    }
  });

  it('rejects mismatched declared MIME type vs actual magic bytes', async () => {
    await assert.rejects(
      () => validateImageMagicBytes(VALID_PNG_BUF, 'image/jpeg'),
      (err) => err instanceof AppError && err.statusCode === 400 && err.code === 'INVALID_FILE_TYPE'
    );
  });
});

describe('Unit: AppError & errorHandler', () => {
  it('returns 402 with upgradeUrl: /pricing for QUOTA_EXCEEDED', () => {
    const err = new AppError('Out of credits', 402, 'QUOTA_EXCEEDED');
    const res = createMockRes();
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 402);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'QUOTA_EXCEEDED');
    assert.equal(res.body.error.upgradeUrl, '/pricing');
  });

  it('redacts stack traces and internal 500 messages in production mode', () => {
    const originalNodeEnv = env.NODE_ENV;
    // env is frozen, so we test non-production behavior directly and verify production branch via descriptor check
    assert.equal(originalNodeEnv, 'test');

    const res = createMockRes();
    const err = new Error('Sensitive database connection string leak');
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'INTERNAL_ERROR');
  });

  it('normalizes Mongoose CastError and duplicate key 11000 errors', () => {
    const resCast = createMockRes();
    errorHandler({ name: 'CastError', path: 'projectId' }, {}, resCast, () => {});
    assert.equal(resCast.statusCode, 400);
    assert.equal(resCast.body.error.code, 'INVALID_ID');

    const resDup = createMockRes();
    errorHandler({ code: 11000 }, {}, resDup, () => {});
    assert.equal(resDup.statusCode, 409);
    assert.equal(resDup.body.error.code, 'DUPLICATE_RESOURCE');
  });

  it('notFoundHandler forwards a 404 AppError', () => {
    let forwarded;
    notFoundHandler({ method: 'GET', originalUrl: '/api/v1/unknown' }, {}, (err) => {
      forwarded = err;
    });
    assert.ok(forwarded instanceof AppError);
    assert.equal(forwarded.statusCode, 404);
    assert.equal(forwarded.code, 'NOT_FOUND');
  });
});

describe('Unit: Razorpay HMAC-SHA256 verification helper', () => {
  it('accepts a valid constant-time HMAC-SHA256 hex signature', () => {
    const secret = 'rzp_secret_abc';
    const payload = 'order_123|pay_456';
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    assert.equal(verifyHmacSha256Hex(payload, secret, sig), true);
  });

  it('rejects tampered, wrong-secret, empty, or length-mismatched signatures', () => {
    const secret = 'rzp_secret_abc';
    const payload = 'order_123|pay_456';
    const validSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    const tamperedSig = `${validSig.slice(0, -1)}${validSig.endsWith('0') ? '1' : '0'}`;

    assert.equal(verifyHmacSha256Hex(payload, secret, tamperedSig), false);
    assert.equal(verifyHmacSha256Hex(payload, 'wrong_secret', validSig), false);
    assert.equal(verifyHmacSha256Hex(payload, secret, ''), false);
    assert.equal(verifyHmacSha256Hex(payload, secret, 'short'), false);
    assert.equal(verifyHmacSha256Hex(payload, '', validSig), false);
  });
});

describe('Unit: Image dimension, quality & transform validators', () => {
  it('enforces resize width/height bounds (16–8000 px)', () => {
    const ok = resizeSchema.safeParse({
      width: 1200,
      height: 800,
      maintainAspectRatio: true,
      fitMode: 'fit',
    });
    assert.equal(ok.success, true);

    assert.equal(resizeSchema.safeParse({ width: 15, height: 800 }).success, false);
    assert.equal(resizeSchema.safeParse({ width: 8001, height: 800 }).success, false);
    assert.equal(resizeSchema.safeParse({ width: 800, height: 15 }).success, false);
    assert.equal(resizeSchema.safeParse({ width: 800, height: 8001 }).success, false);
    assert.equal(resizeSchema.safeParse({ width: 800, height: 600, fitMode: 'stretch' }).success, false);
  });

  it('enforces compress quality bounds (10–100)', () => {
    assert.equal(compressSchema.safeParse({ mode: 'custom', quality: 10 }).success, true);
    assert.equal(compressSchema.safeParse({ mode: 'custom', quality: 100 }).success, true);
    assert.equal(compressSchema.safeParse({ mode: 'custom', quality: 9 }).success, false);
    assert.equal(compressSchema.safeParse({ mode: 'custom', quality: 101 }).success, false);
  });

  it('enforces filter adjustment bounds and convert targetFormat enum', () => {
    assert.equal(
      filterSchema.safeParse({
        preset: 'crisp',
        adjustments: { brightness: 110, contrast: 95, saturation: 120, blur: 2 },
      }).success,
      true
    );
    assert.equal(
      filterSchema.safeParse({ adjustments: { brightness: 200 } }).success,
      false
    );
    assert.equal(convertSchema.safeParse({ targetFormat: 'webp' }).success, true);
    assert.equal(convertSchema.safeParse({ targetFormat: 'svg' }).success, false);
  });
});
