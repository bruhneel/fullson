import client from './client.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const offline = () => Promise.reject(new Error('The admin panel needs the real backend (VITE_USE_MOCK=false).'));

// GET /api/admin/overview → { today, stats, daily, users, truncated }
export const overview = () => (USE_MOCK ? offline() : client.get('/admin/overview').then((r) => r.data));

// GET /api/admin/users/:id → { user, context }
export const userDetail = (id) => (USE_MOCK ? offline() : client.get(`/admin/users/${id}`).then((r) => r.data));

// POST /api/admin/ai → { reply, focus: [{ id, name }] }
export const ask = ({ message, history, userId }) => (USE_MOCK ? offline()
  : client.post('/admin/ai', { message, history, ...(userId && { userId }) }).then((r) => r.data));

export const adminApi = { overview, userDetail, ask };
