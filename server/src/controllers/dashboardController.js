import { buildDashboard } from '../services/dashboardService.js';

// GET /api/dashboard → { nutrition, healthStats, steps, activity, progress, badges, upcoming }
export async function getDashboard(req, res) {
  res.json(await buildDashboard(req.user));
}
