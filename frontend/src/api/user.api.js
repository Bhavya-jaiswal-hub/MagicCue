import apiClient from './client.js';

/**
 * Fetch current-period credit & storage usage (GET /api/v1/users/me/usage).
 */
export const getMyUsage = async () => {
  const response = await apiClient.get('/users/me/usage');
  return response.data?.data ?? response.data;
};

/**
 * Update display name and editor preferences (PATCH /api/v1/users/me).
 */
export const updateMyProfile = async (payload) => {
  const response = await apiClient.patch('/users/me', payload);
  return response.data?.data ?? response.data;
};
