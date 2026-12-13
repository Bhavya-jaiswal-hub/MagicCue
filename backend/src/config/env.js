import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env regardless of whether the process starts from root or backend/
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const REQUIRED_STARTUP_VARS = [
  'NODE_ENV',
  'PORT',
  'CLIENT_URL',
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'GOOGLE_CLIENT_ID',
];
const ALLOWED_NODE_ENVS = new Set(['development', 'test', 'production']);

const missingVars = REQUIRED_STARTUP_VARS.filter((key) => {
  const value = process.env[key];
  return typeof value !== 'string' || value.trim() === '';
});

if (missingVars.length > 0) {
  throw new Error(`Missing required startup environment variable(s): ${missingVars.join(', ')}`);
}

const nodeEnv = process.env.NODE_ENV.trim();
if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
  throw new Error(`Invalid NODE_ENV "${nodeEnv}". Expected one of: development, test, production.`);
}

const parsedPort = Number.parseInt(process.env.PORT, 10);
if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
  throw new Error('Invalid PORT environment variable. Expected an integer between 1 and 65535.');
}

const adminEmails = Object.freeze(
  (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

const cloudinaryCloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
const cloudinaryApiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
const cloudinaryApiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
const clearBackdropApiUrl = (
  process.env.CLEARBACKDROP_API_URL || 'https://clearbackdrop.com/api/v1/remove-background'
).trim();
const clearBackdropApiKey = (process.env.CLEARBACKDROP_API_KEY || '').trim();
const razorpayKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const razorpayWebhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

const cloudinaryVarsSet = [cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret].filter(
  Boolean
).length;
if (cloudinaryVarsSet > 0 && cloudinaryVarsSet < 3) {
  throw new Error(
    'Incomplete Cloudinary configuration. Set all of CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
  );
}

const env = Object.freeze({
  NODE_ENV: nodeEnv,
  PORT: parsedPort,
  CLIENT_URL: process.env.CLIENT_URL.trim(),
  MONGODB_URI: process.env.MONGODB_URI.trim(),
  JWT_SECRET: process.env.JWT_SECRET.trim(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN.trim(),
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID.trim(),
  ADMIN_EMAILS: adminEmails,
  CLOUDINARY_CLOUD_NAME: cloudinaryCloudName,
  CLOUDINARY_API_KEY: cloudinaryApiKey,
  CLOUDINARY_API_SECRET: cloudinaryApiSecret,
  CLEARBACKDROP_API_URL: clearBackdropApiUrl,
  CLEARBACKDROP_API_KEY: clearBackdropApiKey,
  RAZORPAY_KEY_ID: razorpayKeyId,
  RAZORPAY_KEY_SECRET: razorpayKeySecret,
  RAZORPAY_WEBHOOK_SECRET: razorpayWebhookSecret,
});

export default env;
