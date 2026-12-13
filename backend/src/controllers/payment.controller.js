import {
  createOrder,
  getPaymentHistory,
  handleWebhook,
  verifyPayment,
} from '../services/payment.service.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * POST /api/v1/payments/create-order
 */
export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { planId } = req.body;
  const order = await createOrder(req.user._id, planId);

  res.status(201).json({
    success: true,
    data: order,
  });
});

/**
 * POST /api/v1/payments/verify
 */
export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const result = await verifyPayment(req.user._id, req.body);

  res.status(200).json({
    success: true,
    data: {
      payment: result.payment,
      subscription: result.subscription,
      usage: result.usage,
      alreadyCaptured: result.alreadyCaptured,
    },
  });
});

/**
 * POST /api/v1/payments/webhook
 */
export const razorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.get('x-razorpay-signature');
  const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body || {}), 'utf8');
  const result = await handleWebhook(rawBody, signature);

  res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * GET /api/v1/payments/history
 */
export const listPaymentHistory = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const result = await getPaymentHistory(req.user._id, { page, limit });

  res.status(200).json({
    success: true,
    data: result,
  });
});
