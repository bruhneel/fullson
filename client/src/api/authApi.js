import client from './client.js';
import { loginMock, registerMock } from '../mocks/auth.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// POST /api/auth/login → { token, user }
export async function login(credentials) {
  if (USE_MOCK) return loginMock(credentials);
  const { data } = await client.post('/auth/login', credentials);
  return data;
}

// POST /api/auth/register → { token, user }
export async function register(payload) {
  if (USE_MOCK) return registerMock(payload);
  const { data } = await client.post('/auth/register', payload);
  return data;
}

const offline = () => Promise.reject(new Error('Not available in the offline demo.'));

// POST /api/auth/forgot-password → { ok } (same answer whether or not the email exists)
export async function forgotPassword(email) {
  if (USE_MOCK) return offline();
  const { data } = await client.post('/auth/forgot-password', { email });
  return data;
}

// POST /api/auth/reset-password → { token, user }
export async function resetPassword(token, password) {
  if (USE_MOCK) return offline();
  const { data } = await client.post('/auth/reset-password', { token, password });
  return data;
}
