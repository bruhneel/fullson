import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { Routine } from '../models/Routine.js';
import { DEFAULT_TARGETS } from '../models/User.js';
import { computeGoals } from './goalProgressService.js';
import { isoDaysAgo, weekday } from '../utils/dates.js';
import { computeStreak } from './analyticsService.js';

const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
export const goalPct = (value, goal) => {
  const pct = Math.round((value / goal) * 100);
  return pct >= 100 ? `${pct}% · Goal met` : `${pct}%`;
};

// Routine days in order, starting after the one trained most recently (sessions are named after
// the routine day they ran). Nothing trained yet → start from the first day.
export function nextRoutineDays(days, sessions, count = 3) {
  const recent = [...sessions].sort((a, b) => `${b.date} ${b.startTime || ''}`.localeCompare(`${a.date} ${a.startTime || ''}`));
  const last = recent.map((s) => days.indexOf(s.name)).find((i) => i >= 0) ?? -1;
  return Array.from({ length: Math.min(count, days.length) }, (_, i) => days[(last + 1 + i) % days.length]);
}

// Last 7 days (today included) at a glance. Averages skip days with nothing logged; null = no data.
export function weekSummary({ sessions, water, sleep, meals, waterTargetMl, from }) {
  const inWeek = (x) => x.date >= from;
  const avg = (nums, dp = 0) => (nums.length ? Math.round((nums.reduce((a, n) => a + n, 0) / nums.length) * 10 ** dp) / 10 ** dp : null);
  const byDay = (rows, key) => rows.filter(inWeek).reduce((m, r) => m.set(r.date, (m.get(r.date) || 0) + (r[key] || 0)), new Map());
  return {
    workouts: sessions.filter(inWeek).length,
    avgSleepH: avg(sleep.filter(inWeek).map((s) => s.durationH), 1),
    waterDaysHit: [...byDay(water, 'amountMl').values()].filter((ml) => ml >= waterTargetMl).length,
    avgCalories: avg([...byDay(meals, 'calories').values()]),
  };
}

// Port of client/src/mocks/dashboard.js getDashboardMock — same shape, computed from the DB.
export async function buildDashboard(user) {
  const uid = user._id;
  const targets = user.dailyTargets || DEFAULT_TARGETS;
  const today = isoDaysAgo(0);
  const from14 = isoDaysAgo(13);
  const from30 = isoDaysAgo(29);

  const from7 = isoDaysAgo(6);
  const [meals14, sessions30, water7, sleep7, sleepToday, latestWeight, goals, routines, streak] = await Promise.all([
    Meal.find({ userId: uid, date: { $gte: from14 } }).select('date calories').lean(),
    Session.find({ userId: uid, date: { $gte: from30 } }).select('date durationMin calories startTime name').lean(),
    Water.find({ userId: uid, date: { $gte: from7 } }).select('date amountMl').lean(),
    Sleep.find({ userId: uid, date: { $gte: from7 } }).select('date durationH').lean(),
    Sleep.findOne({ userId: uid, date: { $gte: isoDaysAgo(1) } }).sort({ date: -1, createdAt: -1 }).select('durationH quality').lean(),
    Weight.findOne({ userId: uid }).sort({ date: -1, createdAt: -1 }).select('weightKg').lean(),
    computeGoals(user),
    Routine.find({ userId: uid }).sort({ createdAt: -1 }).select('days.name').lean(),
    computeStreak(uid),
  ]);
  const waterToday = water7.filter((w) => w.date === today);

  const onDay = (arr, iso) => arr.filter((x) => x.date === iso);
  const consumed = sum(onDay(meals14, today), 'calories');
  const burned = sum(onDay(sessions30, today), 'calories');
  const water = sum(waterToday, 'amountMl');

  const nutritionBars = Array.from({ length: 14 }, (_, i) => {
    const iso = isoDaysAgo(13 - i);
    return { label: weekday(iso), value: sum(onDay(meals14, iso), 'calories') };
  });
  const activity = Array.from({ length: 7 }, (_, i) => {
    const iso = isoDaysAgo(6 - i);
    return { label: weekday(iso), value: sum(onDay(sessions30, iso), 'durationMin') };
  });

  const progressPercent = goals.length ? Math.round(goals.reduce((a, g) => a + g.progress, 0) / goals.length) : 0;
  const goalsCompleted = goals.filter((g) => g.status === 'completed').length;

  // Next routine days, in order, with the user's usual start time (mode over the last 30 days).
  const times = sessions30.map((s) => s.startTime).filter(Boolean);
  const usual = times.length
    ? [...times.reduce((m, t) => m.set(t, (m.get(t) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1])[0][0]
    : null;
  const days = (routines[0]?.days ?? []).map((d) => d.name); // newest routine only; merging all repeats day names
  const upcoming = nextRoutineDays(days, sessions30).map((name, i) => ({ id: i + 1, name, when: i === 0 ? 'Next up' : 'After that', time: usual }));

  return {
    nutrition: { consumed, goal: targets.calories, remaining: Math.max(0, targets.calories - consumed), bars: nutritionBars },
    healthStats: {
      water: { value: water, unit: 'ml', goal: targets.waterMl },
      caloriesBurned: { value: burned, unit: 'kcal' },
      weight: { value: latestWeight?.weightKg ?? user.weightKg, unit: 'kg' },
    },
    activity,
    progress: { percent: progressPercent, completed: goalsCompleted, total: goals.length },
    badges: {
      sleep: sleepToday ? `${sleepToday.durationH}h` : '—',
      waterGoal: goalPct(water, targets.waterMl),
      sleepQuality: sleepToday ? `${sleepToday.quality * 20}%` : '—', // 1–5 stars → 20–100 %
      workoutLoad: `${Math.min(100, Math.round((burned / 600) * 100))}%`,
    },
    upcoming,
    week: weekSummary({ sessions: sessions30, water: water7, sleep: sleep7, meals: meals14, waterTargetMl: targets.waterMl, from: from7 }),
    streak,
  };
}
