import { Exercise } from '../models/Exercise.js';
import { Session } from '../models/Session.js';
import { notFound } from '../utils/httpError.js';
import { bestSetOf, isWorkingSet } from '../utils/strength.js';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/exercises?search&muscle&equipment → [exercise]
export async function list(req, res) {
  const { search, muscle, equipment } = req.validatedQuery;
  const filter = {};
  if (search) filter.name = { $regex: escapeRe(search), $options: 'i' };
  if (muscle) filter.muscles = { $elemMatch: { $regex: `^${escapeRe(muscle)}$`, $options: 'i' } };
  if (equipment) filter.equipment = equipment;
  res.json(await Exercise.find(filter).sort({ name: 1 }));
}

// GET /api/exercises/:id → exercise
export async function getOne(req, res) {
  const ex = await Exercise.findById(req.params.id);
  if (!ex) throw notFound('Exercise');
  res.json(ex);
}

// GET /api/exercises/:id/history → { exercise, bestSet, e1rmSeries, sessions }
export async function history(req, res) {
  const exercise = await Exercise.findById(req.params.id);
  if (!exercise) throw notFound('Exercise');

  const docs = await Session.find({ userId: req.user._id, 'exercises.name': exercise.name })
    .sort({ date: -1 })
    .select('date name exercises');

  let bestSet = null;
  const sessions = docs.map((doc) => {
    const entry = doc.exercises.find((e) => e.name === exercise.name);
    const sets = entry.sets.filter(isWorkingSet).map(({ type, weightKg, reps }) => ({ type, weightKg, reps }));
    const best = bestSetOf(entry.sets);
    if (best && (!bestSet || best.e1rm > bestSet.e1rm)) bestSet = { ...best, date: doc.date };
    return {
      sessionId: doc.id,
      date: doc.date,
      name: doc.name,
      sets,
      volumeKg: Math.round(sets.reduce((a, s) => a + s.weightKg * s.reps, 0)),
      bestSet: best,
    };
  });

  const e1rmSeries = sessions
    .filter((s) => s.bestSet)
    .map((s) => ({ date: s.date, e1rm: s.bestSet.e1rm }))
    .reverse();

  res.json({ exercise, bestSet, e1rmSeries, sessions });
}
