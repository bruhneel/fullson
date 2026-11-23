import axios from 'axios';

export const ADMIN_SESSION_EXPIRED = 'vitalsync:admin-session-expired';
export const adminApi = axios.create({
  baseURL: import.meta.env.VITE_ADMIN_API_URL || '/api/admin',
  withCredentials: true,
  timeout: 35000,
});

adminApi.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401 && !['/login', '/me'].includes(error.config?.url)) {
    window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED));
  }
  return Promise.reject(error);
});

export const adminError = (error) => error?.response?.status === 404
  ? 'The requested admin resource could not be found. Check the API configuration if this persists.'
  : error?.response?.data?.message || 'Could not reach the administrative API. Try again.';
