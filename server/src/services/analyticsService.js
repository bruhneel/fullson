import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { ACTIVITY_TYPES } from '../models/User.js';
import { computeGoals } from './goalProgressService.js';
import { isoDaysAgo, listDays } from '../utils/dates.js';

// Port of client/src/mocks/analytics.js analyticsSummaryMock, but every per-day number comes from
// a MongoDB aggregation — only the (≤ range-length) daily buckets and the table rows reach JS.
export const CATEGORY_META = {
  all: { label: 'Active minutes', unit: 'min' },
  workout: { label: 'Workout minutes', unit: 'min' },
  meal: { label: 'Calories', unit: 'kcal' },
  water: { label: 'Water', unit: 'ml' },
  sleep: { label: 'Sleep', unit: 'h' },
  weight: { label: 'Weight', unit: 'kg' },
};
const PRESET_DAYS = { '7D': 7, '30D': 30, '90D': 90 };
const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const fmtDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function resolveRange(f) {
  const today = isoDaysAgo(0);
  if (f.preset === 'custom' && f.from && f.to) return { from: f.from, to: f.to };
  const days = PRESET_DAYS[f.preset] || 30;
  return { from: isoDaysAgo(days - 1), to: today };
}

const inRange = (userId, from, to) => ({ userId, date: { $gte: from, $lte: to } });
const byDate = (expr) => [{ $group: { _id: '$date', value: expr } }];
const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.value]));

// Daily value per category: { 'YYYY-MM-DD': number }.
async function dailyValues(cat, userId, from, to, workoutType) {
  const m = inRange(userId, from, to);
  switch (cat) {
    case 'all':
      return toMap(await Session.aggregate([{ $match: m }, ...byDate({ $sum: '$durationMin' })]));
    case 'workout':
      return toMap(await Session.aggregate([{ $match: { ...m, ...(workoutType && { type: workoutType }) } }, ...byDate({ $sum: '$durationMin' })]));
    case 'meal':
      return toMap(await Meal.aggregate([{ $match: m }, ...byDate({ $sum: '$calories' })]));
    case 'water':
      return toMap(await Water.aggregate([{ $match: m }, ...byDate({ $sum: '$amountMl' })]));
    case 'sleep':
    // Several entries on one day: the latest wins, same as the dashboard and the AI coach.
      return toMap(await Sleep.aggregate([{ $match: m }, { $sort: { createdAt: 1 } }, ...byDate({ $last: '$durationH' })]));
    case 'weight':
      return toMap(await Weight.aggregate([{ $match: m }, { $sort: { createdAt: 1 } }, ...byDate({ $last: '$weightKg' })]));
    default:
      return {};
  }
}

// Consecutive days (from today backwards) with any log in any collection — one $unionWith pipeline.
export async function computeStreak(userId) {
  const cutoff = isoDaysAgo(400);
  const stage = (coll) => ({ $unionWith: { coll, pipeline: [{ $match: { userId, date: { $gte: cutoff } } }, { $project: { date: 1 } }] } });
  const rows = await Session.aggregate([
    { $match: { userId, date: { $gte: cutoff } } },
    { $project: { date: 1 } },
    stage('meals'), stage('waters'), stage('sleeps'), stage('weights'),
    { $group: { _id: '$date' } },
  ]);
  const dates = new Set(rows.map((r) => r._id));
  let s = 0;
  while (dates.has(isoDaysAgo(s))) s += 1;
  return s;
}

// Underlying records for the table, projected straight from the pipeline.
async function tableRows(cat, userId, from, to, workoutType) {
  const m = inRange(userId, from, to);
  const jobs = [];
  const want = (c) => cat === 'all' || cat === c;
  if (want('workout')) {
    jobs.push(Session.aggregate([
      { $match: { ...m, ...(workoutType && { type: workoutType }) } },
      { $project: { _id: 0, id: { $toString: '$_id' }, date: 1, category: 'Workout', metric: { $concat: ['$name', ' · ', '$type'] }, value: '$durationMin', unit: 'min' } },
    ]));
  }
  if (want('meal')) {
    jobs.push(Meal.aggregate([{ $match: m }, { $project: { _id: 0, id: { $toString: '$_id' }, date: 1, category: 'Meal', metric: { $concat: ['$name', ' · ', '$type'] }, value: '$calories', unit: 'kcal' } }]));
  }
  if (want('water')) {
    jobs.push(Water.aggregate([{ $match: m }, { $project: { _id: 0, id: { $toString: '$_id' }, date: 1, category: 'Water', metric: 'Intake', value: '$amountMl', unit: 'ml' } }]));
  }
  if (want('sleep')) {
    jobs.push(Sleep.aggregate([{ $match: m }, { $project: { _id: 0, id: { $toString: '$_id' }, date: 1, category: 'Sleep', metric: 'Night', value: '$durationH', unit: 'h' } }]));
  }
  if (want('weight')) {
    jobs.push(Weight.aggregate([{ $match: m }, { $project: { _id: 0, id: { $toString: '$_id' }, date: 1, category: 'Weight', metric: 'Body weight', value: '$weightKg', unit: 'kg' } }]));
  }
  const rows = (await Promise.all(jobs)).flat();
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return rows;
}

export async function summary(user, filters) {
  const userId = user._id;
  const cat = filters.category || 'all';
  const wType = filters.workoutType || '';
  const { from, to } = resolveRange(filters);
  const days = listDays(from, to);
  const m = inRange(userId, from, to);

  const [daily, splitRows, rows, goals, streak, sleepAgg, mealAgg] = await Promise.all([
    dailyValues(cat, userId, from, to, wType),
    cat === 'all' || cat === 'workout'
      ? Session.aggregate([{ $match: { ...m, ...(wType && { type: wType }) } }, { $group: { _id: '$type', value: { $sum: 1 } } }])
      : [],
    tableRows(cat, userId, from, to, wType),
    computeGoals(user),
    computeStreak(userId),
    Sleep.aggregate([{ $match: m }, { $group: { _id: null, avg: { $avg: '$durationH' } } }]),
    // Average daily calories = total / number of distinct days with a meal.
    Meal.aggregate([{ $match: m }, { $group: { _id: '$date', kcal: { $sum: '$calories' } } }, { $group: { _id: null, avg: { $avg: '$kcal' } } }]),
  ]);

  const dayVal = (iso) => (daily[iso] === undefined ? (cat === 'weight' ? null : 0) : daily[iso]);
  const trend = days.map((iso) => ({ date: iso, label: fmtDate(iso), value: dayVal(iso) }));
  const weekly = [];
  for (let i = 0; i < days.length; i += 7) {
    const chunk = days.slice(i, i + 7);
    weekly.push({ label: fmtDate(chunk[0]), value: round(chunk.reduce((a, iso) => a + (dayVal(iso) || 0), 0)) });
  }

  const splitMap = Object.fromEntries(splitRows.map((r) => [r._id, r.value]));
  const workoutSplit = ACTIVITY_TYPES.map((t) => ({ name: t, value: splitMap[t] || 0 })).filter((d) => d.value > 0);

  const gset = filters.goalStatus && filters.goalStatus !== 'all' ? goals.filter((g) => g.status === filters.goalStatus) : goals;
  const goalCompletion = gset.length ? round(gset.reduce((a, g) => a + g.progress, 0) / gset.length) : 0;

  return {
    kpis: {
      goalCompletion,
      streak,
      avgSleep: round(sleepAgg[0]?.avg || 0, 1),
      avgCalories: round(mealAgg[0]?.avg || 0),
    },
    trend,
    weekly,
    workoutSplit,
    table: rows,
    meta: { ...CATEGORY_META[cat], category: cat, from, to },
  };
}
