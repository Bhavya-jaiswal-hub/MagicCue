import apiClient from './client.js';

/**
 * Create a Razorpay payment order for a paid plan (POST /api/v1/payments/create-order).
 */
export const createOrder = async (planId) => {
  const response = await apiClient.post('/payments/create-order', { planId });
  return response.data?.data ?? response.data;
};

/**
 * Verify Razorpay checkout HMAC-SHA256 signature on backend (POST /api/v1/payments/verify).
 */
export const verifyPayment = async (payload) => {
  const response = await apiClient.post('/payments/verify', payload);
  return response.data?.data ?? response.data;
};

/**
 * Fetch paginated payment history for the current user (GET /api/v1/payments/history).
 */
export const getPaymentHistory = async ({ page = 1, limit = 10 } = {}) => {
  const response = await apiClient.get('/payments/history', {
    params: { page, limit },
  });
  return response.data?.data ?? response.data;
};
