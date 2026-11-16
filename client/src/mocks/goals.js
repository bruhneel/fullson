import { getStore, isoDaysAgo } from './seed.js';
import { requireUser, userAfterDelay } from './storage.js';
import { makeMockCrud } from './crud.js';

const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

function periodDays(createdAt, today) {
  const ms = new Date(`${today}T00:00:00`) - new Date(`${createdAt}T00:00:00`);
  return Math.max(1, Math.round(ms / 86400000) + 1);
}

// Enrich a raw goal with a computed `current` value + progress + status, derived from the
// user's logs. Progress caps at 100% for the bar; `progressReal` keeps the true figure.
export function enrichGoal(goal, data, user, today = isoDaysAgo(0)) {
  const since = (arr) => arr.filter((x) => x.date >= goal.createdAt);
  const target = goal.targetValue || 0;
  let current = 0;
  let progress = 0;

  switch (goal.type) {
    case 'weight': {
      const latest = data.weight[data.weight.length - 1]?.weightKg ?? user.weightKg;
      const baseline = goal.startValue ?? user.weightKg; // weight when the goal was set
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
  return { ...goal, current, progress: Math.min(100, progressReal), progressReal, status };
}

// Pure helper (used by the dashboard, which already has the user in hand).
export function computeGoals(user) {
  const data = getStore(user);
  return (data.goals || []).map((g) => enrichGoal(g, data, user));
}

const crud = makeMockCrud('goals');
export const goalsMock = {
  ...crud,
  async list() {
    const user = await userAfterDelay();
    return computeGoals(user);
  },
  create(payload) {
    // Weight goals remember the starting weight (latest weigh-in, else profile), like the server.
    const user = payload.type === 'weight' ? requireUser() : null;
    const weights = user ? getStore(user).weight : [];
    const startValue = user ? weights[weights.length - 1]?.weightKg ?? user.weightKg : undefined;
    return crud.create({ ...payload, ...(user && { startValue }), createdAt: isoDaysAgo(0) });
  },
};
