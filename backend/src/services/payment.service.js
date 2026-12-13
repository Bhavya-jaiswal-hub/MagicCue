import crypto from 'node:crypto';
import env from '../config/env.js';
import getRazorpayClient from '../config/razorpay.js';
import { Notification, Payment, Plan, Subscription, UsageRecord } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { getCurrentPeriodKey } from './quota.service.js';

/**
 * Constant-time hex signature comparison.
 */
export const verifyHmacSha256Hex = (payload, secret, receivedSignature) => {
  if (!secret || typeof receivedSignature !== 'string' || !receivedSignature.trim()) {
    return false;
  }

  const expectedHex = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(receivedSignature.trim(), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
};

/**
 * Idempotently mark a Payment as captured, activate Subscription, upgrade UsageRecord limits,
 * and create a success Notification.
 */
const activateCapturedPayment = async (payment, razorpayPaymentId, razorpaySignature) => {
  const updatedPayment = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: 'captured' } },
    {
      $set: {
        status: 'captured',
        ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
        ...(razorpaySignature ? { razorpaySignature } : {}),
        verifiedAt: new Date(),
        failureReason: null,
      },
    },
    { new: true }
  );

  // Already captured by an earlier /verify or /webhook call: return idempotently without re-granting
  if (!updatedPayment) {
    const [existingPayment, subscription, usage] = await Promise.all([
      Payment.findById(payment._id)
        .populate('planId', 'code name billingCycle priceAmount currency')
        .lean(),
      Subscription.findOne({ userId: payment.userId, status: 'active' }).populate('planId').lean(),
      UsageRecord.findOne({ userId: payment.userId, periodKey: getCurrentPeriodKey() }).lean(),
    ]);
    return {
      payment: existingPayment,
      subscription,
      usage,
      alreadyCaptured: true,
    };
  }

  const plan = await Plan.findById(payment.planId);
  if (!plan) {
    throw new AppError('Associated subscription plan not found', 404, 'PLAN_NOT_FOUND');
  }

  const now = new Date();
  const periodDays = plan.billingCycle === 'yearly' ? 365 : 30;
  const currentPeriodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);

  await Subscription.updateMany(
    { userId: payment.userId, status: 'active' },
    { $set: { status: 'expired' } }
  );

  const subscription = await Subscription.create({
    userId: payment.userId,
    planId: plan._id,
    planCode: plan.code,
    status: 'active',
    currentPeriodStart: now,
    currentPeriodEnd,
    lastPaymentId: updatedPayment._id,
  });

  const periodKey = getCurrentPeriodKey(now);
  const usage = await UsageRecord.findOneAndUpdate(
    { userId: payment.userId, periodKey },
    {
      $set: {
        aiCreditsLimit: plan.quotas.monthlyAiCredits,
        standardOpsLimit: plan.quotas.monthlyStandardOps,
        storageLimitBytes: plan.quotas.maxStorageBytes,
      },
      $setOnInsert: {
        aiCreditsUsed: 0,
        standardOpsUsed: 0,
        storageUsedBytes: 0,
      },
    },
    { new: true, upsert: true }
  ).lean();

  await Notification.create({
    userId: payment.userId,
    type: 'success',
    title: `Upgraded to ${plan.name}`,
    message: `Welcome to ${plan.name}! Your new credits and storage limits are now active.`,
    actionUrl: '/dashboard',
  });

  const populatedSub = await Subscription.findById(subscription._id).populate('planId').lean();

  return {
    payment: updatedPayment,
    subscription: populatedSub,
    usage,
    alreadyCaptured: false,
  };
};

/**
 * Create a Razorpay order for an active paid plan using server-side DB pricing.
 */
export const createOrder = async (userId, planId) => {
  const plan = await Plan.findById(planId).lean();
  if (!plan || !plan.isActive) {
    throw new AppError('Subscription plan not found or inactive', 404, 'PLAN_NOT_FOUND');
  }

  if (plan.billingCycle === 'free' || plan.priceAmount <= 0) {
    throw new AppError('Cannot create a payment order for a free plan', 400, 'FREE_PLAN_ORDER');
  }

  const razorpay = getRazorpayClient();
  const receipt = `mc_${String(userId).slice(-8)}_${Date.now()}`.slice(0, 40);

  const order = await razorpay.orders.create({
    amount: plan.priceAmount,
    currency: plan.currency || 'INR',
    receipt,
    notes: {
      userId: String(userId),
      planId: String(plan._id),
      planCode: plan.code,
    },
  });

  await Payment.create({
    userId,
    planId: plan._id,
    razorpayOrderId: order.id,
    amount: plan.priceAmount,
    currency: plan.currency || 'INR',
    status: 'pending',
  });

  return {
    orderId: order.id,
    amount: plan.priceAmount,
    currency: plan.currency || 'INR',
    keyId: env.RAZORPAY_KEY_ID,
    plan: {
      id: plan._id,
      code: plan.code,
      name: plan.name,
      billingCycle: plan.billingCycle,
    },
  };
};

/**
 * Verify Razorpay checkout HMAC-SHA256 signature and activate subscription idempotently.
 */
export const verifyPayment = async (
  userId,
  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
) => {
  if (!env.RAZORPAY_KEY_SECRET) {
    throw new AppError(
      'Razorpay payment gateway is not configured on this server.',
      503,
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, userId });
  if (!payment) {
    throw new AppError('Payment order not found', 404, 'PAYMENT_ORDER_NOT_FOUND');
  }

  const isValid = verifyHmacSha256Hex(
    `${razorpay_order_id}|${razorpay_payment_id}`,
    env.RAZORPAY_KEY_SECRET,
    razorpay_signature
  );

  if (!isValid) {
    console.warn(
      `[Payment Security] Invalid Razorpay signature for order ${razorpay_order_id} by user ${userId}`
    );

    if (payment.status !== 'captured') {
      await Payment.findOneAndUpdate(
        { _id: payment._id, status: { $ne: 'captured' } },
        {
          $set: {
            status: 'failed',
            failureReason: 'Invalid payment signature',
          },
        }
      );

      await Notification.create({
        userId,
        type: 'error',
        title: 'Payment Verification Failed',
        message: 'We could not verify your payment signature. No plan changes were applied.',
        actionUrl: '/pricing',
      });
    }

    throw new AppError('Invalid payment signature', 400, 'INVALID_PAYMENT_SIGNATURE');
  }

  return activateCapturedPayment(payment, razorpay_payment_id, razorpay_signature);
};

/**
 * Verify Razorpay webhook X-Razorpay-Signature over raw body and process payment events idempotently.
 */
export const handleWebhook = async (rawBody, signatureHeader) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    throw new AppError(
      'Razorpay webhook secret is not configured on this server.',
      503,
      'WEBHOOK_NOT_CONFIGURED'
    );
  }

  if (!rawBody || !verifyHmacSha256Hex(rawBody, env.RAZORPAY_WEBHOOK_SECRET, signatureHeader)) {
    console.warn('[Payment Security] Invalid Razorpay webhook signature received');
    throw new AppError('Invalid webhook signature', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody));
  } catch {
    throw new AppError('Invalid webhook JSON payload', 400, 'INVALID_JSON');
  }

  const event = payload?.event;
  const paymentEntity = payload?.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;
  const razorpayPaymentId = paymentEntity?.id;

  if (!orderId) {
    return { received: true, ignored: true };
  }

  const payment = await Payment.findOne({ razorpayOrderId: orderId });
  if (!payment) {
    return { received: true, ignored: true };
  }

  if (event === 'payment.captured') {
    await activateCapturedPayment(payment, razorpayPaymentId, null);
    return { received: true };
  }

  if (event === 'payment.failed') {
    const updated = await Payment.findOneAndUpdate(
      { _id: payment._id, status: 'pending' },
      {
        $set: {
          status: 'failed',
          ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
          failureReason:
            paymentEntity?.error_description ||
            paymentEntity?.error_reason ||
            'Payment failed at gateway',
        },
      },
      { new: true }
    );

    if (updated) {
      await Notification.create({
        userId: payment.userId,
        type: 'error',
        title: 'Payment Failed',
        message: 'Your recent payment attempt did not succeed. Please try again from Pricing.',
        actionUrl: '/pricing',
      });
    }
    return { received: true };
  }

  return { received: true, ignored: true };
};

/**
 * List paginated payment history for the authenticated user.
 */
export const getPaymentHistory = async (userId, { page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Payment.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('planId', 'code name billingCycle')
      .lean(),
    Payment.countDocuments({ userId }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
  };
};
