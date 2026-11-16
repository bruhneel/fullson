import { Goal } from '../models/Goal.js';
import { Weight } from '../models/Weight.js';
import { computeGoals } from '../services/goalProgressService.js';
import { notFound } from '../utils/httpError.js';
import { todayISO } from '../utils/logResource.js';

const owned = (req) => ({ _id: req.params.id, userId: req.user._id });

// Starting point for a weight goal: the latest weigh-in, else the profile weight.
async function startWeight(user) {
  const latest = await Weight.findOne({ userId: user._id }).sort({ date: -1, createdAt: -1 }).select('weightKg').lean();
  return latest?.weightKg ?? user.weightKg;
}

// GET /api/goals → [goal + { current, progress, progressReal, status }]
export async function list(req, res) {
  res.json(await computeGoals(req.user));
}

// POST /api/goals → 201 goal (createdAt = today)
export async function create(req, res) {
  const body = { ...req.body };
  if (body.type !== 'custom') delete body.current;
  if (body.type === 'weight') body.startValue = await startWeight(req.user);
  res.status(201).json(await Goal.create({ ...body, userId: req.user._id, createdAt: todayISO() }));
}

// PUT /api/goals/:id → goal
export async function update(req, res) {
  const g = await Goal.findOne(owned(req));
  if (!g) throw notFound('Goal');
  g.set(req.body);
  if (g.type !== 'custom') g.current = undefined;
  if (g.type === 'weight' && g.startValue == null) g.startValue = await startWeight(req.user);
  await g.save();
  res.json(g);
}

// DELETE /api/goals/:id → { id }
export async function remove(req, res) {
  const g = await Goal.findOneAndDelete(owned(req));
  if (!g) throw notFound('Goal');
  res.json({ id: g.id });
}
