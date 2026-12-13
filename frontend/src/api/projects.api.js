import apiClient from './client.js';

/**
 * Fetch recent user projects for the Dashboard (GET /api/v1/projects?limit=6).
 * Phase 5/7 implements the backend endpoint; returns [] gracefully if not yet mounted.
 */
export const getRecentProjects = async (limit = 6) => {
  try {
    const response = await apiClient.get('/projects', {
      params: { limit, sort: 'newest', page: 1 },
    });
    const payload = response.data?.data ?? response.data;
    if (Array.isArray(payload)) {
      return payload;
    }
    return payload?.projects || payload?.items || [];
  } catch (error) {
    if (error?.status === 404 || error?.code === 'NOT_FOUND') {
      return [];
    }
    throw error;
  }
};
