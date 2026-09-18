import { summary } from '../services/analyticsService.js';

// GET /api/analytics/summary?preset&from&to&category&workoutType&goalStatus
export async function getSummary(req, res) {
  res.json(await summary(req.user, req.validatedQuery));
}
