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
