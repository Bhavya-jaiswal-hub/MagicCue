import apiClient from './client.js';

/**
 * Upload an original image to POST /api/v1/uploads with determinate progress reporting.
 */
export const uploadImage = async ({ file, projectName, onUploadProgress, signal }) => {
  const formData = new FormData();
  formData.append('image', file);
  if (projectName && projectName.trim()) {
    formData.append('projectName', projectName.trim());
  }

  const response = await apiClient.post('/uploads', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 120000,
    signal,
    onUploadProgress: (progressEvent) => {
      if (!onUploadProgress || !progressEvent.total) return;
      const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total));
      onUploadProgress(percent);
    },
  });

  return response.data?.data ?? response.data;
};
