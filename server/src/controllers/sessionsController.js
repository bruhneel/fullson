import { Session } from '../models/Session.js';
import { notFound } from '../utils/httpError.js';
import { bestSetOf, isWorkingSet } from '../utils/strength.js';
import { computePrs } from '../services/prService.js';

const owned = (req) => ({ _id: req.params.id, userId: req.user._id });

// GET /api/workouts?from&to&type[&page&limit] → [session] (or a page envelope when `page` is given)
export async function list(req, res) {
  const { from, to, type, page, limit } = req.validatedQuery;
  const filter = { userId: req.user._id };
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  if (type) filter.type = type;
  const q = Session.find(filter).sort({ date: -1, createdAt: -1 });
  if (!page) return res.json(await q);
  const [items, total] = await Promise.all([q.skip((page - 1) * limit).limit(limit), Session.countDocuments(filter)]);
  res.json({ items, total, page, limit, pages: Math.ceil(total / limit) });
}

// GET /api/workouts/last?exercise=Name → { sessionId, date, sets, bestSet } | null
export async function lastPerformance(req, res) {
  const { exercise } = req.validatedQuery;
  const doc = await Session.findOne({ userId: req.user._id, 'exercises.name': exercise })
    .sort({ date: -1, createdAt: -1 })
    .select('date name exercises');
  if (!doc) return res.json(null);
  const entry = doc.exercises.find((e) => e.name === exercise);
  const sets = entry.sets.filter(isWorkingSet).map(({ type, weightKg, reps }) => ({ type, weightKg, reps }));
  res.json({ sessionId: doc.id, date: doc.date, name: doc.name, sets, bestSet: bestSetOf(entry.sets) });
}

// GET /api/workouts/:id → session
export async function getOne(req, res) {
  const s = await Session.findOne(owned(req));
  if (!s) throw notFound('Session');
  res.json(s);
}

// POST /api/workouts → 201 session (+ prs[] for strength sessions)
export async function create(req, res) {
  const s = new Session({ ...req.body, userId: req.user._id });
  if (s.exercises) s.prs = await computePrs(s);
  await s.save();
  res.status(201).json(s);
}

// PUT /api/workouts/:id → session
export async function update(req, res) {
  const s = await Session.findOne(owned(req));
  if (!s) throw notFound('Session');
  s.set(req.body);
  if (s.exercises) s.prs = await computePrs(s);
  await s.save();
  res.json(s);
}

// DELETE /api/workouts/:id → { id }
export async function remove(req, res) {
  const s = await Session.findOneAndDelete(owned(req));
  if (!s) throw notFound('Session');
  res.json({ id: s.id });
}
