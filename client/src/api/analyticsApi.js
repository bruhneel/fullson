import client from './client.js';
import { analyticsSummaryMock } from '../mocks/analytics.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// GET /api/analytics/summary?preset&from&to&category&workoutType&goalStatus
// → { kpis, trend, weekly, workoutSplit, table, meta }
export function getSummary(filters = {}) {
  if (USE_MOCK) return analyticsSummaryMock(filters);
  return client.get('/analytics/summary', { params: filters }).then((r) => r.data);
}

export const analyticsApi = { getSummary };
