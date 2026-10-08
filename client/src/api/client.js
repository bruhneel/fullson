import axios from 'axios';

import { TOKEN_KEY, DATA_CHANGED, clearSession } from '../utils/session.js';
export { TOKEN_KEY, USER_KEY, DATA_CHANGED } from '../utils/session.js';

// Central axios client. Base URL from env; JWT attached per request; 401 clears the
// session and bounces to /login. Used only when VITE_USE_MOCK=false.
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Lets the server resolve "today" in the user's time zone rather than its own clock.
  config.headers['X-Time-Zone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return config;
});

client.interceptors.response.use(
  (res) => {
    if (res.config.method !== 'get') window.dispatchEvent(new Event(DATA_CHANGED));
    return res;
  },
  (error) => {
    if (error.response?.status === 401) {
      clearSession();
      // Notify AuthContext in this tab as well; redirect if not already on login.
      if (!window.location.pathname.startsWith('/login')) window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

export default client;
