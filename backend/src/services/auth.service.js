import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { Notification, Plan, Subscription, UsageRecord, User } from '../models/index.js';

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

const getCurrentPeriodKey = (date = new Date()) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const sanitizeUser = (user) => ({
  id: user._id.toString(),
  googleId: user.googleId,
  email: user.email,
  name: user.name,
  avatarUrl: user.avatarUrl,
  role: user.role,
  status: user.status,
  preferences: user.preferences,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

const verifyGoogleIdToken = async (idToken) => {
  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
  } catch {
    throw new AppError('Invalid or expired Google credential', 401, 'INVALID_GOOGLE_TOKEN');
  }

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError('Google account email is not verified', 401, 'INVALID_GOOGLE_TOKEN');
  }

  const fallbackName = payload.email.split('@')[0].slice(0, 80);
  const rawName = (payload.name || fallbackName).trim();
  const safeName = rawName.length >= 2 ? rawName.slice(0, 80) : 'MagicCue User';

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: safeName,
    avatarUrl: payload.picture || null,
  };
};

const ensureUserWorkspaceProvisioned = async (user) => {
  let subscription = await Subscription.findOne({
    userId: user._id,
    status: 'active',
  }).populate('planId');

  let activePlan = subscription?.planId || null;

  if (!subscription || !activePlan) {
    activePlan = await Plan.findOne({ code: 'free', isActive: true });
    if (!activePlan) {
      throw new AppError(
        'Default subscription plan is not configured',
        500,
        'PLAN_CONFIGURATION_ERROR'
      );
    }

    if (!subscription) {
      subscription = await Subscription.create({
        userId: user._id,
        planId: activePlan._id,
        planCode: activePlan.code,
        status: 'active',
        currentPeriodStart: new Date(),
        currentPeriodEnd: null,
      });
    }
  }

  const periodKey = getCurrentPeriodKey();
  let usage = await UsageRecord.findOne({ userId: user._id, periodKey });

  if (!usage) {
    usage = await UsageRecord.create({
      userId: user._id,
      periodKey,
      aiCreditsUsed: 0,
      aiCreditsLimit: activePlan.quotas.monthlyAiCredits,
      standardOpsUsed: 0,
      standardOpsLimit: activePlan.quotas.monthlyStandardOps,
      storageUsedBytes: 0,
      storageLimitBytes: activePlan.quotas.maxStorageBytes,
    });
  }

  const subscriptionData = {
    id: subscription._id.toString(),
    planCode: subscription.planCode,
    planName: activePlan.name,
    status: subscription.status,
    currentPeriodStart: subscription.currentPeriodStart,
    currentPeriodEnd: subscription.currentPeriodEnd,
    quotas: activePlan.quotas,
  };

  const usageData = {
    periodKey: usage.periodKey,
    planName: activePlan.name,
    aiCreditsUsed: usage.aiCreditsUsed,
    aiCreditsLimit: usage.aiCreditsLimit,
    standardOpsUsed: usage.standardOpsUsed,
    standardOpsLimit: usage.standardOpsLimit,
    storageUsedBytes: usage.storageUsedBytes,
    storageLimitBytes: usage.storageLimitBytes,
  };

  return { subscription: subscriptionData, usage: usageData };
};

export const loginWithGoogle = async (idToken) => {
  const googleProfile = await verifyGoogleIdToken(idToken);
  const isAllowlistedAdmin = env.ADMIN_EMAILS.includes(googleProfile.email);

  let user = await User.findOne({
    $or: [{ googleId: googleProfile.googleId }, { email: googleProfile.email }],
  });

  if (!user) {
    user = await User.create({
      googleId: googleProfile.googleId,
      email: googleProfile.email,
      name: googleProfile.name,
      avatarUrl: googleProfile.avatarUrl,
      role: isAllowlistedAdmin ? 'admin' : 'user',
      status: 'active',
      lastLoginAt: new Date(),
    });

    await Notification.create({
      userId: user._id,
      type: 'success',
      title: 'Welcome to MagicCue!',
      message:
        'Your workspace is ready with free monthly AI credits. Upload an image to start editing.',
      actionUrl: '/dashboard',
    });
  } else {
    if (user.status === 'suspended') {
      throw new AppError(
        'Your account has been suspended. Please contact support.',
        403,
        'ACCOUNT_SUSPENDED'
      );
    }

    user.googleId = googleProfile.googleId;
    user.avatarUrl = googleProfile.avatarUrl || user.avatarUrl;
    user.lastLoginAt = new Date();
    if (isAllowlistedAdmin && user.role !== 'admin') {
      user.role = 'admin';
    }
    await user.save();
  }

  const { subscription, usage } = await ensureUserWorkspaceProvisioned(user);

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );

  return {
    token,
    user: sanitizeUser(user),
    subscription,
    usage,
  };
};

export const getAuthenticatedSession = async (user) => {
  const { subscription, usage } = await ensureUserWorkspaceProvisioned(user);
  return {
    user: sanitizeUser(user),
    subscription,
    usage,
  };
};
