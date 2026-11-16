import { Goal } from '../models/Goal.js';
import { Session } from '../models/Session.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { todayISO } from '../utils/logResource.js';

const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

function periodDays(createdAt, today) {
  const ms = new Date(`${today}T00:00:00`) - new Date(`${createdAt}T00:00:00`);
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

// Port of client/src/mocks/goals.js enrichGoal — same current / progress / progressReal / status
// rules. `data` = { workouts, water, sleep, latestWeightKg } already scoped to the user.
export function enrichGoal(goal, data, user, today = todayISO()) {
  const since = (arr) => arr.filter((x) => x.date >= goal.createdAt);
  const target = goal.targetValue || 0;
  let current = 0;
  let progress = 0;

  switch (goal.type) {
    case 'weight': {
      const latest = data.latestWeightKg ?? user.weightKg;
      const baseline = goal.startValue ?? user.weightKg;
      current = round(latest, 1);
      const denom = target - baseline;
      progress = denom === 0 ? 100 : ((current - baseline) / denom) * 100;
      break;
    }
    case 'workout_minutes':
      current = sum(since(data.workouts), 'durationMin');
      progress = (current / target) * 100;
      break;
    case 'workout_sessions':
      current = since(data.workouts).length;
      progress = (current / target) * 100;
      break;
    case 'calories':
      current = sum(since(data.workouts), 'calories');
      progress = (current / target) * 100;
      break;
    case 'water':
      current = round(sum(since(data.water), 'amountMl') / periodDays(goal.createdAt, today));
      progress = (current / target) * 100;
      break;
    case 'sleep': {
      const nights = since(data.sleep);
      current = nights.length ? round(sum(nights, 'durationH') / nights.length, 1) : 0;
      progress = (current / target) * 100;
      break;
    }
    default: // custom
      current = goal.current || 0;
      progress = target ? (current / target) * 100 : 0;
  }

  progress = Math.max(0, progress);
  const progressReal = round(progress);
  const complete = progressReal >= 100;
  const status = complete ? 'completed' : today > goal.deadline ? 'overdue' : 'in_progress';
  return { ...goal.toJSON(), current, progress: Math.min(100, progressReal), progressReal, status };
}

// Loads the user's goals plus only the logs needed (from the earliest goal's createdAt onward).
export async function computeGoals(user) {
  const goals = await Goal.find({ userId: user._id }).sort({ createdAt: -1, _id: -1 });
  if (!goals.length) return [];
  const from = goals.reduce((m, g) => (g.createdAt < m ? g.createdAt : m), goals[0].createdAt);
  const needs = (t) => goals.some((g) => g.type === t);
  const uid = user._id;
  const [workouts, water, sleep, latestWeight] = await Promise.all([
    needs('workout_minutes') || needs('workout_sessions') || needs('calories')
      ? Session.find({ userId: uid, date: { $gte: from } }).select('date durationMin calories').lean() : [],
    needs('water') ? Water.find({ userId: uid, date: { $gte: from } }).select('date amountMl').lean() : [],
    needs('sleep') ? Sleep.find({ userId: uid, date: { $gte: from } }).select('date durationH').lean() : [],
    needs('weight') ? Weight.findOne({ userId: uid }).sort({ date: -1, createdAt: -1 }).select('weightKg').lean() : null,
  ]);
  const data = { workouts, water, sleep, latestWeightKg: latestWeight?.weightKg ?? null };
  return goals.map((g) => enrichGoal(g, data, user));
}
