import apiClient from './client.js';

/**
 * List active user projects with search, sort, operationType filter, and pagination.
 */
export const listProjects = async ({
  search = '',
  sort = 'newest',
  operationType = 'all',
  page = 1,
  limit = 12,
} = {}) => {
  const response = await apiClient.get('/projects', {
    params: { search, sort, operationType, page, limit },
  });
  return response.data?.data ?? response.data;
};

/**
 * Fetch project metadata, original image, versions, and operations.
 */
export const getProject = async (projectId) => {
  const response = await apiClient.get(`/projects/${projectId}`);
  return response.data?.data ?? response.data;
};

/**
 * Rename project or update activeVersionId.
 */
export const updateProject = async (projectId, payload) => {
  const response = await apiClient.patch(`/projects/${projectId}`, payload);
  return response.data?.data ?? response.data;
};

/**
 * Soft-delete project (30-day grace period per DEC-06).
 */
export const deleteProject = async (projectId) => {
  const response = await apiClient.delete(`/projects/${projectId}`);
  return response.data?.data ?? response.data;
};

/**
 * Restore a soft-deleted project within the 30-day grace period (DEC-06).
 */
export const restoreProject = async (projectId) => {
  const response = await apiClient.post(`/projects/${projectId}/restore`);
  return response.data?.data ?? response.data;
};

/**
 * Non-destructively restore a previous version by creating vN+1 (DISC-05).
 */
export const restoreProjectVersion = async (projectId, versionId) => {
  const response = await apiClient.post(`/projects/${projectId}/versions/${versionId}/restore`);
  return response.data?.data ?? response.data;
};
