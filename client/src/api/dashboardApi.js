import client from './client.js';
import { getDashboardMock } from '../mocks/dashboard.js';
import { userAfterDelay } from '../mocks/storage.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// GET /api/dashboard → aggregated summary for the authenticated user.
export async function getDashboard() {
  if (USE_MOCK) {
    const user = await userAfterDelay(350);
    return getDashboardMock(user);
  }
  const { data } = await client.get('/dashboard');
  return data;
}
