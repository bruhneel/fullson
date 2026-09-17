import { getStore, isoDaysAgo, nextId } from './seed.js';
import { USER_KEY } from '../api/client.js';

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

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
      const baseline = user.weightKg;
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

// In-session mock CRUD for goals; list() returns enriched goals.
export const goalsMock = {
  async list() {
    await delay();
    const user = currentUser();
    if (!user) throw new Error('Not signed in.');
    return computeGoals(user);
  },
  async create(payload) {
    await delay();
    const user = currentUser();
    if (!user) throw new Error('Not signed in.');
    const goal = { id: nextId('goal'), createdAt: isoDaysAgo(0), ...payload };
    getStore(user).goals.unshift(goal);
    return goal;
  },
  async update(id, payload) {
    await delay();
    const user = currentUser();
    const arr = getStore(user).goals;
    const i = arr.findIndex((g) => g.id === id);
    if (i === -1) throw new Error('Goal not found.');
    arr[i] = { ...arr[i], ...payload, id };
    return arr[i];
  },
  async remove(id) {
    await delay();
    const user = currentUser();
    const arr = getStore(user).goals;
    const i = arr.findIndex((g) => g.id === id);
    if (i !== -1) arr.splice(i, 1);
    return { id };
  },
};
