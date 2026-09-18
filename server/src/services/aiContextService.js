import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { Exercise } from '../models/Exercise.js';
import { computeGoals } from './goalProgressService.js';
import { summary as analyticsSummary } from './analyticsService.js';
import { isoDaysAgo, listDays } from '../utils/dates.js';

const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const fmtHM = (h) => `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;

// Per-day buckets for the last N days across the five log collections — aggregation only,
// so at most N rows per collection reach JS.
async function dailyBuckets(userId, days) {
  const from = isoDaysAgo(days - 1);
  const m = { userId, date: { $gte: from } };
  const [sessions, meals, water, sleep, weight, muscles] = await Promise.all([
    Session.aggregate([{ $match: m }, { $group: { _id: '$date', sessions: { $sum: 1 }, minutes: { $sum: '$durationMin' }, kcalOut: { $sum: '$calories' }, volumeKg: { $sum: { $ifNull: ['$volumeKg', 0] } }, strength: { $sum: { $cond: [{ $isArray: '$exercises' }, 1, 0] } } } }]),
    Meal.aggregate([{ $match: m }, { $group: { _id: '$date', kcalIn: { $sum: '$calories' }, proteinG: { $sum: '$proteinG' }, carbsG: { $sum: '$carbsG' }, fatG: { $sum: '$fatG' } } }]),
    Water.aggregate([{ $match: m }, { $group: { _id: '$date', waterMl: { $sum: '$amountMl' } } }]),
    Sleep.aggregate([{ $match: m }, { $sort: { createdAt: 1 } }, { $group: { _id: '$date', sleepH: { $first: '$durationH' }, quality: { $first: '$quality' } } }]),
    Weight.aggregate([{ $match: m }, { $sort: { createdAt: 1 } }, { $group: { _id: '$date', weightKg: { $last: '$weightKg' } } }]),
    // Completed working sets per muscle group, per day.
    Session.aggregate([
      { $match: { ...m, exercises: { $exists: true } } },
      { $unwind: '$exercises' }, { $unwind: '$exercises.sets' },
      { $match: { 'exercises.sets.done': true, 'exercises.sets.type': { $ne: 'warmup' } } },
      { $unwind: '$exercises.muscles' },
      { $group: { _id: { date: '$date', muscle: '$exercises.muscles' }, sets: { $sum: 1 } } },
    ]),
  ]);
  const idx = (rows) => Object.fromEntries(rows.map((r) => [r._id, r]));
  const S = idx(sessions); const M = idx(meals); const W = idx(water); const Z = idx(sleep); const G = idx(weight);
  const setsByDay = {};
  for (const r of muscles) (setsByDay[r._id.date] ||= {})[r._id.muscle] = r.sets;
  return listDays(from, isoDaysAgo(0)).map((date) => ({
    date,
    sessions: S[date]?.sessions || 0, strength: S[date]?.strength || 0, minutes: S[date]?.minutes || 0, kcalOut: S[date]?.kcalOut || 0, volumeKg: S[date]?.volumeKg || 0,
    kcalIn: M[date]?.kcalIn ?? null, proteinG: M[date]?.proteinG ?? null, carbsG: M[date]?.carbsG ?? null, fatG: M[date]?.fatG ?? null,
    waterMl: W[date]?.waterMl ?? null,
    sleepH: Z[date]?.sleepH ?? null, quality: Z[date]?.quality ?? null,
    weightKg: G[date]?.weightKg ?? null,
    setsByMuscle: setsByDay[date] || {},
  }));
}

const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
const present = (rows, k) => rows.map((r) => r[k]).filter((v) => v != null);
const sumBy = (rows, k) => rows.reduce((a, r) => a + (r[k] || 0), 0);
const topMuscles = (rows, n) => {
  const t = {};
  rows.forEach((r) => Object.entries(r.setsByMuscle).forEach(([m, s]) => { t[m] = (t[m] || 0) + s; }));
  return Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, n).map(([muscle, sets]) => ({ muscle, sets }));
};

function rollup(rows, target) {
  const kcal = present(rows, 'kcalIn');
  const water = present(rows, 'waterMl');
  const sleep = present(rows, 'sleepH');
  const weights = present(rows, 'weightKg');
  return {
    days: rows.length,
    sessions: sumBy(rows, 'sessions'),
    strengthSessions: sumBy(rows, 'strength'),
    activeMinutes: sumBy(rows, 'minutes'),
    volumeKg: round(sumBy(rows, 'volumeKg')),
    setsByMuscle: topMuscles(rows, 8),
    avgKcalIn: kcal.length ? round(avg(kcal)) : null,
    avgProteinG: kcal.length ? round(avg(present(rows, 'proteinG'))) : null,
    avgCarbsG: kcal.length ? round(avg(present(rows, 'carbsG'))) : null,
    avgFatG: kcal.length ? round(avg(present(rows, 'fatG'))) : null,
    daysWithMeals: kcal.length,
    avgWaterMl: water.length ? round(avg(water)) : null,
    waterTargetHitDays: water.filter((v) => v >= (target.waterMl || 2500)).length,
    daysWithWater: water.length,
    avgSleepH: sleep.length ? round(avg(sleep), 1) : null,
    avgSleepQuality: sleep.length ? round(avg(present(rows, 'quality')), 1) : null,
    nightsLogged: sleep.length,
    weightStartKg: weights[0] ?? null,
    weightEndKg: weights.at(-1) ?? null,
    weighIns: weights.length,
  };
}

// Compact, user-scoped context for the coach prompt. Aggregates only — never raw rows.
export async function buildContext(user, { includeLibrary = false, analytics = null } = {}) {
  const target = user.dailyTargets || {};
  const [rows30, goals, library, analyticsSummaryData] = await Promise.all([
    dailyBuckets(user._id, 30),
    computeGoals(user),
    includeLibrary ? Exercise.find().select('name primaryMuscle equipment').sort({ name: 1 }).lean() : null,
    analytics ? analyticsSummary(user, analytics) : null,
  ]);
  const last7 = rows30.slice(-7);
  const prev7 = rows30.slice(-14, -7);
  const weeks = [0, 1, 2, 3].map((i) => {
    const chunk = rows30.slice(Math.max(0, rows30.length - 7 * (i + 1)), rows30.length - 7 * i);
    const r = rollup(chunk, target);
    return { weekEnding: chunk.at(-1).date, sessions: r.sessions, activeMinutes: r.activeMinutes, volumeKg: r.volumeKg, avgKcalIn: r.avgKcalIn, avgSleepH: r.avgSleepH, avgWaterMl: r.avgWaterMl };
  }).reverse();

  return {
    today: isoDaysAgo(0),
    profile: {
      age: user.age, gender: user.gender, heightCm: user.heightCm, weightKg: user.weightKg, goal: String(user.goal).replace(/_/g, ' '),
      dailyTargets: target, targetWeightKg: user.targetWeightKg, unitPreference: user.unitPreference,
    },
    thisWeek: rollup(last7, target),
    lastWeek: rollup(prev7, target),
    last30Days: rollup(rows30, target),
    weeklyTrend: weeks,
    last7Days: last7.map(({ setsByMuscle, ...r }) => r),
    goals: goals.map((g) => ({ title: g.title, type: g.type, target: `${g.targetValue} ${g.unit}`, current: `${g.current} ${g.unit}`, progressPct: g.progressReal, status: g.status, deadline: g.deadline })),
    ...(analyticsSummaryData && {
      analyticsView: {
        filters: analyticsSummaryData.meta,
        kpis: analyticsSummaryData.kpis,
        weeklyTotals: analyticsSummaryData.weekly,
        workoutSplit: analyticsSummaryData.workoutSplit,
        records: analyticsSummaryData.table.length,
      },
    }),
    ...(library && { exerciseLibrary: library.map((e) => ({ id: e._id.toString(), name: e.name, muscle: e.primaryMuscle, equipment: e.equipment })) }),
  };
}

// Insight cards — computed in code from the DB (never by the model). Same keys/shape as the
// client mock: { key, label, value, sub, delta?, empty }.
export async function computeInsights(user) {
  const target = user.dailyTargets || {};
  const rows = await dailyBuckets(user._id, 14);
  const last7 = rows.slice(-7);
  const prev7 = rows.slice(0, 7);
  const today = rows.at(-1);
  const w = sumBy(last7, 'sessions');
  const wPrev = sumBy(prev7, 'sessions');
  const top = topMuscles(last7, 1)[0] || null;
  const sleep = present(last7, 'sleepH');
  const water = present(last7, 'waterMl');
  const hit = water.filter((v) => v >= (target.waterMl || 2500)).length;
  const calTarget = target.calories || 0;
  const mealsToday = today.kcalIn != null;
  return [
    { key: 'workouts', label: 'Weekly workouts', value: `${w}`, sub: `vs ${wPrev} last week`, delta: w - wPrev, empty: w === 0 && wPrev === 0 },
    {
      key: 'energy', label: 'Daily energy balance',
      value: mealsToday ? `${today.kcalIn.toLocaleString()} / ${calTarget.toLocaleString()} kcal` : '—',
      sub: mealsToday ? `${Math.max(0, calTarget - today.kcalIn).toLocaleString()} kcal remaining today` : 'No meals logged today',
      empty: !mealsToday,
    },
    { key: 'muscle', label: 'Most-trained muscle (7d)', value: top ? top.muscle : '—', sub: top ? `${top.sets} sets this week` : 'No strength sets logged this week', empty: !top },
    {
      key: 'sleep', label: 'Avg sleep (7d)',
      value: sleep.length ? fmtHM(avg(sleep)) : '—',
      sub: sleep.length ? `${sleep.length} nights · quality ${round(avg(present(last7, 'quality')), 1)}/5` : 'No sleep logged',
      empty: !sleep.length,
    },
    {
      key: 'water', label: 'Water goal hit rate (7d)',
      value: water.length ? `${Math.round((hit / 7) * 100)}%` : '—',
      sub: water.length ? `${(target.waterMl || 2500).toLocaleString()} ml target` : 'No water logged',
      empty: !water.length,
    },
  ];
}
