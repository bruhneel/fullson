import { Routine } from '../models/Routine.js';
import { notFound } from '../utils/httpError.js';

// Keep client-supplied day ids on update so sessions' dayId references stay valid.
const withDayIds = (days) => days.map(({ id, ...d }) => (id ? { _id: id, ...d } : d));

const owned = (req) => ({ _id: req.params.id, userId: req.user._id });

// GET /api/routines → [routine] (newest first)
export async function list(req, res) {
  res.json(await Routine.find({ userId: req.user._id }).sort({ createdAt: -1 }));
}

// GET /api/routines/:id → routine
export async function getOne(req, res) {
  const r = await Routine.findOne(owned(req));
  if (!r) throw notFound('Routine');
  res.json(r);
}

// POST /api/routines → 201 routine
export async function create(req, res) {
  const r = await Routine.create({ ...req.body, days: withDayIds(req.body.days), userId: req.user._id });
  res.status(201).json(r);
}

// PUT /api/routines/:id → routine (full replace; source kept unless provided)
export async function update(req, res) {
  const r = await Routine.findOne(owned(req));
  if (!r) throw notFound('Routine');
  const { source, ...rest } = req.body;
  Object.assign(r, rest, { days: withDayIds(rest.days) });
  if (source) r.source = source;
  await r.save();
  res.json(r);
}

// DELETE /api/routines/:id → { id }
export async function remove(req, res) {
  const r = await Routine.findOneAndDelete(owned(req));
  if (!r) throw notFound('Routine');
  res.json({ id: r.id });
}

// POST /api/routines/:id/duplicate → 201 routine ("<name> (copy)", source "user", fresh day ids)
export async function duplicate(req, res) {
  const src = await Routine.findOne(owned(req));
  if (!src) throw notFound('Routine');
  const copy = await Routine.create({
    userId: req.user._id,
    name: `${src.name} (copy)`,
    source: 'user',
    goal: src.goal,
    daysPerWeek: src.daysPerWeek,
    equipment: src.equipment,
    durationMin: src.durationMin,
    days: src.days.map((d) => ({ name: d.name, muscles: d.muscles, exercises: d.exercises.map((e) => e.toObject()) })),
  });
  res.status(201).json(copy);
}
