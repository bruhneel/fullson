import { Session } from '../models/Session.js';
import { bestSetOf } from '../utils/strength.js';

// Best working set (by Epley e1RM) per exercise across a user's other sessions.
export async function bestBefore(userId, names, excludeId = null, transaction = null) {
  if (!names.length) return {};
  const filter = { userId, 'exercises.name': { $in: names } };
  if (excludeId) filter._id = { $ne: excludeId };
  // ponytail: reads every earlier session containing these exercises (plain objects, two fields).
  // Fine for years of logs; move the max-e1RM into an aggregation if saves ever get slow.
  const docs = await Session.find(filter).select('exercises.name exercises.sets').session(transaction).lean();
  const best = {};
  for (const doc of docs) {
    for (const ex of doc.exercises) {
      if (!names.includes(ex.name)) continue;
      const b = bestSetOf(ex.sets);
      if (b && (!best[ex.name] || b.e1rm > best[ex.name].e1rm)) best[ex.name] = b;
    }
  }
  return best;
}

// PRs for a session: exercises whose best working set beats every prior session's e1RM.
export async function computePrs(session, transaction = null) {
  const exercises = session.exercises || [];
  const prev = await bestBefore(session.userId, exercises.map((e) => e.name), session._id, transaction);
  return exercises
    .map((ex) => {
      const b = bestSetOf(ex.sets);
      if (!b) return null;
      const p = prev[ex.name];
      if (p && p.e1rm >= b.e1rm) return null;
      return { exercise: ex.name, weightKg: b.weightKg, reps: b.reps, e1rm: b.e1rm, prevE1rm: p ? p.e1rm : null };
    })
    .filter(Boolean);
}
