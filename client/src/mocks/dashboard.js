import { getStore, isoDaysAgo } from './seed.js';
import { computeGoals } from './goals.js';
import { DEFAULT_TARGETS } from '../utils/options.js';


const sum = (arr, key) => arr.reduce((a, x) => a + (x[key] || 0), 0);
// Goal-progress label: show the real percentage, flag when the goal is met/exceeded.
const goalPct = (value, goal) => {
  const pct = Math.round((value / goal) * 100);
  return pct >= 100 ? `${pct}% · Goal met` : `${pct}%`;
};
const weekday = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

// Mirrors server weekSummary(): last 7 days, averages over logged days only (null = nothing logged).
function weekSummary(data, waterTargetMl) {
  const from = isoDaysAgo(6);
  const inWeek = (x) => x.date >= from;
  const avg = (nums, dp = 0) => (nums.length ? Math.round((nums.reduce((a, n) => a + n, 0) / nums.length) * 10 ** dp) / 10 ** dp : null);
  const byDay = (rows, key) => rows.filter(inWeek).reduce((m, r) => m.set(r.date, (m.get(r.date) || 0) + (r[key] || 0)), new Map());
  return {
    workouts: data.workouts.filter(inWeek).length,
    avgSleepH: avg(data.sleep.filter(inWeek).map((s) => s.durationH), 1),
    waterDaysHit: [...byDay(data.water, 'amountMl').values()].filter((ml) => ml >= waterTargetMl).length,
    avgCalories: avg([...byDay(data.meals, 'calories').values()]),
  };
}

// Consecutive days, from today back, with anything logged.
function streakOf(data) {
  const days = new Set([...data.workouts, ...data.meals, ...data.water, ...data.sleep, ...data.weight].map((x) => x.date));
  let s = 0;
  while (days.has(isoDaysAgo(s))) s += 1;
  return s;
}

// Builds the dashboard summary from the shared 30-day store for the given user.
export function getDashboardMock(user) {
  const data = getStore(user);
  const targets = user.dailyTargets || DEFAULT_TARGETS;
  const today = isoDaysAgo(0);
  const onDay = (arr, iso) => arr.filter((x) => x.date === iso);

  const todaysMeals = onDay(data.meals, today);
  const consumed = sum(todaysMeals, 'calories');
  const burned = sum(onDay(data.workouts, today), 'calories');
  const waterToday = sum(onDay(data.water, today), 'amountMl');
  const sleepToday = onDay(data.sleep, today)[0];
  const latestWeight = data.weight[data.weight.length - 1]?.weightKg ?? user.weightKg;

  // Last 14 days calorie bars
  const nutritionBars = Array.from({ length: 14 }, (_, i) => {
    const iso = isoDaysAgo(13 - i);
    return { label: weekday(iso), value: sum(onDay(data.meals, iso), 'calories') };
  });

  // Last 7 days activity (workout minutes)
  const activity = Array.from({ length: 7 }, (_, i) => {
    const iso = isoDaysAgo(6 - i);
    return { label: weekday(iso), value: sum(onDay(data.workouts, iso), 'durationMin') };
  });

  // Progress Statistics = average progress across the user's goals (see Goals / Stage 8).
  const goals = computeGoals(user);
  const progressPercent = goals.length
    ? Math.round(goals.reduce((a, g) => a + g.progress, 0) / goals.length)
    : 0;
  const goalsCompleted = goals.filter((g) => g.status === 'completed').length;

  return {
    nutrition: { consumed, goal: targets.calories, remaining: Math.max(0, targets.calories - consumed), bars: nutritionBars },
    healthStats: {
      water: { value: waterToday, unit: 'ml', goal: targets.waterMl },
      caloriesBurned: { value: burned, unit: 'kcal' },
      weight: { value: latestWeight, unit: 'kg' },
    },
    activity,
    progress: { percent: progressPercent, completed: goalsCompleted, total: goals.length },
    badges: {
      sleep: sleepToday ? `${sleepToday.durationH}h` : '—',
      waterGoal: goalPct(waterToday, targets.waterMl),
      sleepQuality: sleepToday ? `${sleepToday.quality * 20}%` : '—', // 1–5 stars → 20–100 %
      workoutLoad: `${Math.min(100, Math.round((burned / 600) * 100))}%`,
    },
    upcoming: [
      { id: 1, name: 'Strength Training', when: 'Next up', time: '4:00 PM' },
      { id: 2, name: 'Cycling Session', when: 'After that', time: '6:30 PM' },
      { id: 3, name: 'Swimming', when: 'After that', time: '7:00 AM' },
    ],
    week: weekSummary(data, targets.waterMl),
    streak: streakOf(data),
  };
}
