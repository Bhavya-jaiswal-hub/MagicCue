import apiClient from './client.js';

export const googleLogin = async (idToken) => {
  const response = await apiClient.post('/auth/google', { idToken });
  return response.data?.data;
};

export const getCurrentUser = async () => {
  const response = await apiClient.get('/auth/me');
  return response.data?.data;
};

export const logoutUser = async () => {
  const response = await apiClient.post('/auth/logout');
  return response.data;
};
