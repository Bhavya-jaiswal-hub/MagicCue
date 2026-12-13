import apiClient from './client.js';

/**
 * AI Background Removal via ClearBackdrop (DEC-01).
 */
export const removeBackground = async (projectId, sourceVersionId) => {
  const response = await apiClient.post(
    `/images/${projectId}/remove-background`,
    { sourceVersionId },
    { timeout: 65000 }
  );
  return response.data?.data ?? response.data;
};

/**
 * Resize image via Cloudinary.
 */
export const resizeImage = async (projectId, payload) => {
  const response = await apiClient.post(`/images/${projectId}/resize`, payload);
  return response.data?.data ?? response.data;
};

/**
 * Compress image via Cloudinary.
 */
export const compressImage = async (projectId, payload) => {
  const response = await apiClient.post(`/images/${projectId}/compress`, payload);
  return response.data?.data ?? response.data;
};

/**
 * Apply filter preset and/or adjustments via Cloudinary.
 */
export const filterImage = async (projectId, payload) => {
  const response = await apiClient.post(`/images/${projectId}/filter`, payload);
  return response.data?.data ?? response.data;
};

/**
 * Convert image format (png, jpg, webp, avif) via Cloudinary.
 */
export const convertImage = async (projectId, payload) => {
  const response = await apiClient.post(`/images/${projectId}/convert`, payload);
  return response.data?.data ?? response.data;
};

/**
 * Download a specific version as a browser file attachment.
 */
export const downloadVersionFile = async (projectId, versionId, fallbackFilename) => {
  const response = await apiClient.get(`/images/${projectId}/versions/${versionId}/download`, {
    responseType: 'blob',
    timeout: 60000,
  });

  const disposition = response.headers?.['content-disposition'] || '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] || fallbackFilename || 'magiccue-image.png';

  const blobUrl = URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
};
