import client, { USER_KEY } from './client.js';
import { getDashboardMock } from '../mocks/dashboard.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

// GET /api/dashboard → aggregated summary for the authenticated user.
export async function getDashboard() {
  if (USE_MOCK) {
    await delay();
    const user = currentUser();
    if (!user) throw new Error('Not signed in.');
    return getDashboardMock(user);
  }
  const { data } = await client.get('/dashboard');
  return data;
}
