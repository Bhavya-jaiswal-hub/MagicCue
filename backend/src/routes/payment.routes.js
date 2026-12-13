import { Router } from 'express';
import {
  createPaymentOrder,
  listPaymentHistory,
  razorpayWebhook,
  verifyRazorpayPayment,
} from '../controllers/payment.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createOrderSchema,
  paymentHistoryQuerySchema,
  verifyPaymentSchema,
} from '../validators/payment.validator.js';

const router = Router();

// Public webhook endpoint verified via X-Razorpay-Signature over rawBody
router.post('/webhook', razorpayWebhook);

router.use(requireAuth);

router.post('/create-order', validate(createOrderSchema, 'body'), createPaymentOrder);
router.post('/verify', validate(verifyPaymentSchema, 'body'), verifyRazorpayPayment);
router.get('/history', validate(paymentHistoryQuerySchema, 'query'), listPaymentHistory);

export default router;
