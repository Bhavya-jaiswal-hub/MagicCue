import apiClient from './client.js';

/**
 * Fetch paginated account-level image processing history (GET /api/v1/history).
 */
export const getHistory = async ({
  operationType = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) => {
  const response = await apiClient.get('/history', {
    params: { operationType, status, page, limit },
  });
  return response.data?.data ?? response.data;
};
