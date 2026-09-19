import axios from 'axios';

export const TOKEN_KEY = 'vitalsync_token';
export const USER_KEY = 'vitalsync_user';

// Central axios client. Base URL from env; JWT attached per request; 401 clears the
// session and bounces to /login. Used only when VITE_USE_MOCK=false.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      // Let AuthContext's storage listener update state; redirect if not already on login.
      if (!window.location.pathname.startsWith('/login')) window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

export default client;
