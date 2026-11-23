import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { computeGoals } from './goalProgressService.js';
import { summary as analyticsSummary } from './analyticsService.js';
import { isoDaysAgo, listDays } from '../utils/dates.js';

const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const fmtHM = (h) => `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;

// Per-day buckets for the last N days across the five log collections — aggregation only,
// so at most N rows per collection reach JS.
async function dailyBuckets(userId, days) {
  const from = isoDaysAgo(days - 1);
  const m = { userId, date: { $gte: from, $lte: isoDaysAgo(0) } };
  const [sessions, meals, water, sleep, weight, muscles] = await Promise.all([
    Session.aggregate([{ $match: m }, { $group: { _id: '$date', sessions: { $sum: 1 }, minutes: { $sum: '$durationMin' }, kcalOut: { $sum: '$calories' }, volumeKg: { $sum: { $ifNull: ['$volumeKg', 0] } }, strength: { $sum: { $cond: [{ $isArray: '$exercises' }, 1, 0] } } } }]),
    Meal.aggregate([{ $match: m }, { $group: { _id: '$date', kcalIn: { $sum: '$calories' }, proteinG: { $sum: '$proteinG' }, carbsG: { $sum: '$carbsG' }, fatG: { $sum: '$fatG' } } }]),
    Water.aggregate([{ $match: m }, { $group: { _id: '$date', waterMl: { $sum: '$amountMl' } } }]),
    Sleep.aggregate([{ $match: m }, { $sort: { createdAt: 1 } }, { $group: { _id: '$date', sleepH: { $last: '$durationH' }, quality: { $last: '$quality' } } }]),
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
    from: rows[0]?.date, through: rows.at(-1)?.date, days: rows.length,
    sessions: sumBy(rows, 'sessions'),
    strengthSessions: sumBy(rows, 'strength'),
    activeMinutes: sumBy(rows, 'minutes'),
    volumeKg: round(sumBy(rows, 'volumeKg')),
    setsByMuscle: topMuscles(rows, Infinity),
    avgKcalIn: kcal.length ? round(avg(kcal)) : null,
    avgProteinG: kcal.length ? round(avg(present(rows, 'proteinG'))) : null,
    avgCarbsG: kcal.length ? round(avg(present(rows, 'carbsG'))) : null,
    avgFatG: kcal.length ? round(avg(present(rows, 'fatG'))) : null,
    daysWithMeals: kcal.length,
    totalWaterMl: water.length ? sumBy(rows, 'waterMl') : null,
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

const fields = {
  workouts: ['sessions', 'strengthSessions', 'activeMinutes', 'volumeKg', 'setsByMuscle'],
  nutrition: ['avgKcalIn', 'avgProteinG', 'avgCarbsG', 'avgFatG', 'daysWithMeals'],
  water: ['totalWaterMl', 'avgWaterMl', 'waterTargetHitDays', 'daysWithWater'],
  sleep: ['avgSleepH', 'avgSleepQuality', 'nightsLogged'],
  body: ['weightStartKg', 'weightEndKg', 'weighIns'],
};
const dayFields = {
  workouts: ['sessions', 'minutes', 'volumeKg'],
  nutrition: ['kcalIn', 'proteinG', 'carbsG', 'fatG'],
  water: ['waterMl'], sleep: ['sleepH', 'quality'], body: ['weightKg'],
};
const pick = (record, names) => Object.fromEntries(names.map((name) => [name, record[name]]));

// Only the requested topics reach Groq. Database queries are always scoped to the authenticated user.
export async function buildContext(user, { topics, analytics, window = 'general' }) {
  const selected = topics.filter((topic) => fields[topic]);
  const target = user.dailyTargets || {};
  const today = isoDaysAgo(0);
  const [rows, goals, analyticsData] = await Promise.all([
    selected.length ? dailyBuckets(user._id, 30) : [],
    topics.includes('goals') ? computeGoals(user) : [],
    analytics && topics.includes('analytics') ? analyticsSummary(user, analytics) : null,
  ]);
  const context = { today };

  if (rows.length) {
    const weekdaysElapsed = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7 + 1;
    const periods = {
      thisWeek: rows.slice(-weekdaysElapsed),
      lastWeek: rows.slice(-weekdaysElapsed - 7, -weekdaysElapsed),
      lastSevenDays: rows.slice(-7),
      precedingSevenDays: rows.slice(-14, -7),
      last30Days: rows,
    };
    const aggregateFields = ['from', 'through', 'days', ...selected.flatMap((topic) => fields[topic])];
    context.weekStartsOn = 'Monday';
    const included = {
      today: ['lastSevenDays'],
      calendar_week: ['thisWeek', 'lastWeek'],
      previous_week: ['lastWeek'],
      rolling_week: ['lastSevenDays', 'precedingSevenDays'],
      month: ['last30Days'],
      general: ['thisWeek', 'lastWeek', 'last30Days'],
    };
    for (const key of included[window] || included.general) {
      const days = periods[key];
      const summary = rollup(days, target);
      context[key] = pick(summary, aggregateFields);
      if (selected.includes('workouts')) {
        const lowest = summary.setsByMuscle.at(-1)?.sets;
        context[key].leastTrainedAmongLoggedMuscles = summary.setsByMuscle.filter(({ sets }) => sets === lowest);
      }
    }
    const [current, previous] = [context.thisWeek, context.lastWeek];
    if (selected.includes('water') && current && previous) {
      context.waterComparison = {
        thisWeekToDate: current.totalWaterMl,
        lastWeekFull: previous.totalWaterMl,
        loggedTotalDifferenceMl: current.totalWaterMl == null || previous.totalWaterMl == null
          ? null : current.totalWaterMl - previous.totalWaterMl,
        thisWeekLoggedDays: current.daysWithWater,
        lastWeekLoggedDays: previous.daysWithWater,
      };
    }
    const daily = ['date', ...selected.flatMap((topic) => dayFields[topic])];
    if (window === 'today' || window === 'general') {
      context.todayLogs = pick(rows.at(-1), daily);
      context.yesterday = pick(rows.at(-2), daily);
    }
    if (window === 'rolling_week') context.recentDays = rows.slice(-7).map((row) => pick(row, daily));
  }

  if (topics.includes('workouts') || topics.includes('body')) context.unitPreference = user.unitPreference;
  if (topics.includes('workouts') || topics.includes('goals')) context.fitnessGoal = user.goal;
  if (topics.includes('nutrition') || topics.includes('sleep') || topics.includes('water')) {
    const targetFields = { nutrition: 'calories', sleep: 'sleepHours', water: 'waterMl' };
    context.targets = pick(target, selected.map((topic) => targetFields[topic]).filter(Boolean));
  }
  if (topics.includes('goals')) {
    context.goals = goals.slice(0, 12).map((goal) => pick(goal, ['type', 'unit', 'targetValue', 'current', 'progressReal', 'status', 'deadline']));
  }
  if (analyticsData) {
    context.analyticsView = {
      filters: analyticsData.meta, kpis: analyticsData.kpis,
      weeklyTotals: analyticsData.weekly, workoutSplit: analyticsData.workoutSplit,
      records: analyticsData.table.length,
    };
  }
  return context;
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
