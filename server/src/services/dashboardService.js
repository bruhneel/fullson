import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { Routine } from '../models/Routine.js';
import { DEFAULT_TARGETS } from '../models/User.js';
import { computeGoals } from './goalProgressService.js';
import { isoDaysAgo, weekday } from '../utils/dates.js';

const STEP_GOAL = 10000;
const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
const goalPct = (value, goal) => {
  const pct = Math.round((value / goal) * 100);
  return pct >= 100 ? `${pct}% · Goal met` : `${pct}%`;
};

// Port of client/src/mocks/dashboard.js getDashboardMock — same shape, computed from the DB.
export async function buildDashboard(user) {
  const uid = user._id;
  const targets = user.dailyTargets || DEFAULT_TARGETS;
  const today = isoDaysAgo(0);
  const from14 = isoDaysAgo(13);
  const from30 = isoDaysAgo(29);

  const [meals14, sessions30, waterToday, sleepToday, latestWeight, goals, routines] = await Promise.all([
    Meal.find({ userId: uid, date: { $gte: from14 } }).select('date calories').lean(),
    Session.find({ userId: uid, date: { $gte: from30 } }).select('date durationMin calories startTime name').lean(),
    Water.find({ userId: uid, date: today }).select('amountMl').lean(),
    Sleep.findOne({ userId: uid, date: { $gte: isoDaysAgo(1) } }).sort({ date: -1, createdAt: -1 }).select('durationH quality').lean(),
    Weight.findOne({ userId: uid }).sort({ date: -1, createdAt: -1 }).select('weightKg').lean(),
    computeGoals(user),
    Routine.find({ userId: uid }).sort({ createdAt: -1 }).select('days.name').lean(),
  ]);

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
  const days = (routines[0]?.days ?? []).map((d) => d.name).slice(0, 4); // newest routine only; merging all repeats day names
  const upcoming = days.map((name, i) => ({ id: i + 1, name, when: i < 2 ? 'Today' : 'Tomorrow', time: usual }));

  return {
    nutrition: { consumed, goal: targets.calories, remaining: Math.max(0, targets.calories - consumed), bars: nutritionBars },
    healthStats: {
      water: { value: water, unit: 'ml', goal: targets.waterMl },
      caloriesBurned: { value: burned, unit: 'kcal' },
      weight: { value: latestWeight?.weightKg ?? user.weightKg, unit: 'kg' },
    },
    steps: { value: Math.round(Math.min(STEP_GOAL + 6000, 6500 + burned * 12)), goal: STEP_GOAL },
    activity,
    progress: { percent: progressPercent, completed: goalsCompleted, total: goals.length },
    badges: {
      sleep: sleepToday ? `${sleepToday.durationH}h` : '—',
      waterGoal: goalPct(water, targets.waterMl),
      recovery: sleepToday ? `${Math.min(100, sleepToday.quality * 20 + 5)}%` : '—',
      workoutLoad: `${Math.min(100, Math.round((burned / 600) * 100))}%`,
    },
    upcoming,
  };
}
