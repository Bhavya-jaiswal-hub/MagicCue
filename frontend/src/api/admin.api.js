import apiClient from './client.js';

/**
 * Fetch platform KPIs and tool processing breakdown (GET /api/v1/admin/metrics).
 */
export const getAdminMetrics = async () => {
  const response = await apiClient.get('/admin/metrics');
  return response.data?.data?.metrics ?? response.data?.data ?? response.data;
};

/**
 * Fetch paginated user list for admin management (GET /api/v1/admin/users).
 */
export const getAdminUsers = async ({ search = '', status = '', page = 1, limit = 10 } = {}) => {
  const response = await apiClient.get('/admin/users', {
    params: { search, status, page, limit },
  });
  return response.data?.data ?? response.data;
};

/**
 * Suspend or reactivate a user account (PATCH /api/v1/admin/users/:userId/status).
 */
export const updateAdminUserStatus = async (userId, status) => {
  const response = await apiClient.patch(`/admin/users/${userId}/status`, { status });
  return response.data?.data?.user ?? response.data?.data ?? response.data;
};

/**
 * Fetch paginated failed image operations (GET /api/v1/admin/operations/failed).
 */
export const getAdminFailedOperations = async ({ provider = '', page = 1, limit = 5 } = {}) => {
  const response = await apiClient.get('/admin/operations/failed', {
    params: { provider, page, limit },
  });
  return response.data?.data ?? response.data;
};

/**
 * Fetch paginated platform payment records (GET /api/v1/admin/payments).
 */
export const getAdminPayments = async ({ status = '', page = 1, limit = 10 } = {}) => {
  const response = await apiClient.get('/admin/payments', {
    params: { status, page, limit },
  });
  return response.data?.data ?? response.data;
};
