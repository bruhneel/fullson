import { getStore, isoDaysAgo } from './seed.js';
import { computeGoals } from './goals.js';
import { USER_KEY } from '../api/client.js';
import { fmtDate } from '../utils/format.js';
import { WORKOUT_TYPES } from '../schemas/logSchemas.js';

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
const mean = (arr, key) => (arr.length ? sum(arr, key) / arr.length : 0);
const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const onDay = (arr, iso) => arr.filter((x) => x.date === iso);

export const CATEGORY_META = {
  all: { label: 'Active minutes', unit: 'min' },
  workout: { label: 'Workout minutes', unit: 'min' },
  meal: { label: 'Calories', unit: 'kcal' },
  water: { label: 'Water', unit: 'ml' },
  sleep: { label: 'Sleep', unit: 'h' },
  weight: { label: 'Weight', unit: 'kg' },
};

const PRESET_DAYS = { '7D': 7, '30D': 30, '90D': 90 };

function resolveRange(filters) {
  const today = isoDaysAgo(0);
  if (filters.preset === 'custom' && filters.from && filters.to) {
    return { from: filters.from, to: filters.to };
  }
  const days = PRESET_DAYS[filters.preset] || 30;
  return { from: isoDaysAgo(days - 1), to: today };
}

function listDays(from, to) {
  const out = [];
  const d = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const p = (x) => String(x).padStart(2, '0');
  while (d <= end) {
    out.push(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`);
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function computeStreak(data) {
  const arrays = [data.workouts, data.meals, data.water, data.sleep, data.weight];
  let s = 0;
  for (let i = 0; i < 400; i += 1) {
    const iso = isoDaysAgo(i);
    if (arrays.some((arr) => arr.some((x) => x.date === iso))) s += 1;
    else break;
  }
  return s;
}

// GET /api/analytics/summary — everything the Analytics page needs, computed from the mock logs.
export async function analyticsSummaryMock(filters = {}) {
  await delay();
  const user = currentUser();
  if (!user) throw new Error('Not signed in.');
  const data = getStore(user);

  const cat = filters.category || 'all';
  const wType = filters.workoutType || '';
  const { from, to } = resolveRange(filters);
  const days = listDays(from, to);
  const inRange = (iso) => iso >= from && iso <= to;
  const wkFilter = (w) => !wType || w.type === wType;

  const dayVal = {
    all: (iso) => sum(onDay(data.workouts, iso), 'durationMin'),
    workout: (iso) => sum(onDay(data.workouts, iso).filter(wkFilter), 'durationMin'),
    meal: (iso) => sum(onDay(data.meals, iso), 'calories'),
    water: (iso) => sum(onDay(data.water, iso), 'amountMl'),
    sleep: (iso) => onDay(data.sleep, iso)[0]?.durationH ?? 0,
    weight: (iso) => onDay(data.weight, iso)[0]?.weightKg ?? null,
  }[cat];

  const trend = days.map((iso) => ({ date: iso, label: fmtDate(iso), value: dayVal(iso) }));

  const weekly = [];
  for (let i = 0; i < days.length; i += 7) {
    const chunk = days.slice(i, i + 7);
    weekly.push({ label: fmtDate(chunk[0]), value: round(chunk.reduce((a, iso) => a + (dayVal(iso) || 0), 0)) });
  }

  const rangeWorkouts = data.workouts.filter((w) => inRange(w.date) && wkFilter(w));
  const workoutSplit = WORKOUT_TYPES
    .map((t) => ({ name: t, value: rangeWorkouts.filter((w) => w.type === t).length }))
    .filter((d) => d.value > 0);

  // Underlying records table
  const rows = [];
  const push = (arr, category, metric, value, unit) =>
    arr.filter((x) => inRange(x.date)).forEach((x) => rows.push({ id: x.id, date: x.date, category, metric: metric(x), value: value(x), unit }));
  if (cat === 'all' || cat === 'workout') push(data.workouts.filter(wkFilter), 'Workout', (x) => `${x.name} · ${x.type}`, (x) => x.durationMin, 'min');
  if (cat === 'all' || cat === 'meal') push(data.meals, 'Meal', (x) => `${x.name} · ${x.type}`, (x) => x.calories, 'kcal');
  if (cat === 'all' || cat === 'water') push(data.water, 'Water', () => 'Intake', (x) => x.amountMl, 'ml');
  if (cat === 'all' || cat === 'sleep') push(data.sleep, 'Sleep', () => 'Night', (x) => x.durationH, 'h');
  if (cat === 'all' || cat === 'weight') push(data.weight, 'Weight', () => 'Body weight', (x) => x.weightKg, 'kg');
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  // KPIs
  const goals = computeGoals(user);
  const gset = !filters.goalStatus || filters.goalStatus === 'all' ? goals : goals.filter((g) => g.status === filters.goalStatus);
  const goalCompletion = gset.length ? round(gset.reduce((a, g) => a + g.progress, 0) / gset.length) : 0;
  const sleepInRange = data.sleep.filter((x) => inRange(x.date));
  const mealDays = new Set(data.meals.filter((x) => inRange(x.date)).map((x) => x.date));
  const avgCalories = mealDays.size ? round(sum(data.meals.filter((x) => inRange(x.date)), 'calories') / mealDays.size) : 0;

  return {
    kpis: {
      goalCompletion,
      streak: computeStreak(data),
      avgSleep: round(mean(sleepInRange, 'durationH'), 1),
      avgCalories,
    },
    trend,
    weekly,
    workoutSplit,
    table: rows,
    meta: { ...CATEGORY_META[cat], category: cat, from, to },
  };
}
