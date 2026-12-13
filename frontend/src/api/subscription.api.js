import apiClient from './client.js';

/**
 * Fetch active subscription plans configured in MongoDB (GET /api/v1/subscriptions/plans).
 */
export const getPlans = async () => {
  const response = await apiClient.get('/subscriptions/plans');
  const payload = response.data?.data ?? response.data;
  if (Array.isArray(payload)) {
    return payload;
  }
  return payload?.plans || [];
};

/**
 * Fetch the authenticated user's active subscription (GET /api/v1/subscriptions/current).
 */
export const getCurrentSubscription = async () => {
  const response = await apiClient.get('/subscriptions/current');
  const payload = response.data?.data ?? response.data;
  return payload?.subscription || null;
};
