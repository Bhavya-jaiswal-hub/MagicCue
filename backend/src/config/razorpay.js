import Razorpay from 'razorpay';
import env from './env.js';
import AppError from '../utils/AppError.js';

let razorpayInstance = null;

/**
 * Lazily return a configured Razorpay SDK client, throwing 503 if keys are missing.
 */
export const getRazorpayClient = () => {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new AppError(
      'Razorpay payment gateway is not configured on this server.',
      503,
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }

  return razorpayInstance;
};

export default getRazorpayClient;
