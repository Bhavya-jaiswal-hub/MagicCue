import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!apiBaseUrl) {
  console.warn('[API Client] VITE_API_BASE_URL is not configured.');
}

const apiClient = axios.create({
  baseURL: (apiBaseUrl || '/api/v1').replace(/\/+$/, ''),
  withCredentials: true,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

/**
 * Normalize Axios errors into a consistent { status, code, message, details } object.
 */
export const normalizeApiError = (error) => {
  if (error?.response) {
    const { status, data } = error.response;
    const serverError = data?.error || {};
    return {
      status,
      code: serverError.code || 'API_ERROR',
      message: serverError.message || `Request failed with status ${status}`,
      details: serverError.details,
    };
  }

  if (error?.request) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the MagicCue API server.',
    };
  }

  return {
    status: 0,
    code: 'CLIENT_ERROR',
    message: error?.message || 'An unexpected client error occurred.',
  };
};

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);

export default apiClient;
