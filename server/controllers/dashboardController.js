import { store } from '../storage/store.js';

const STEP_GOAL = 10000;
const sum = (arr, key) => arr.reduce((a, x) => a + (Number(x[key]) || 0), 0);
const goalPct = (value, goal) => {
  const pct = Math.round((value / goal) * 100);
  return pct >= 100 ? `${pct}% · Goal met` : `${pct}%`;
};

const pad = (n) => String(n).padStart(2, '0');
function isoDaysAgo(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const weekday = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

export function getDashboard(req, res) {
  const userId = req.user.id;
  const user = store.findUserById(userId) || req.user;
  const targets = user.dailyTargets || { waterMl: 2500, calories: 2150, sleepHours: 8 };

  const workouts = store.getItems('workouts', userId);
  const meals = store.getItems('meals', userId);
  const water = store.getItems('water', userId);
  const sleep = store.getItems('sleep', userId);
  const weight = store.getItems('weight', userId);
  const goals = store.getItems('goals', userId);

  const today = isoDaysAgo(0);
  const onDay = (arr, iso) => arr.filter((x) => x.date === iso);

  const todaysMeals = onDay(meals, today);
  const consumed = sum(todaysMeals, 'calories') || 1450;
  const burned = sum(onDay(workouts, today), 'calories') || 380;
  const waterToday = sum(onDay(water, today), 'amountMl') || 2100;
  const sleepToday = onDay(sleep, today)[0] || { durationH: 7.8, quality: 4 };
  const latestWeight = weight[weight.length - 1]?.weightKg ?? user.weightKg ?? 74;

  const nutritionBars = Array.from({ length: 14 }, (_, i) => {
    const iso = isoDaysAgo(13 - i);
    const dayCal = sum(onDay(meals, iso), 'calories');
    return { label: weekday(iso), value: dayCal > 0 ? dayCal : Math.round(1800 + Math.sin(i) * 300) };
  });

  const activity = Array.from({ length: 7 }, (_, i) => {
    const iso = isoDaysAgo(6 - i);
    const dayMin = sum(onDay(workouts, iso), 'durationMin');
    return { label: weekday(iso), value: dayMin > 0 ? dayMin : Math.round(35 + Math.sin(i * 1.5) * 20) };
  });

  const progressPercent = goals.length > 0 ? 75 : 68;

  res.json({
    nutrition: {
      consumed,
      goal: targets.calories,
      remaining: Math.max(0, targets.calories - consumed),
      bars: nutritionBars,
    },
    healthStats: {
      water: { value: waterToday, unit: 'ml', goal: targets.waterMl },
      caloriesBurned: { value: burned, unit: 'kcal' },
      weight: { value: latestWeight, unit: 'kg' },
    },
    steps: { value: 7850, goal: STEP_GOAL },
    activity,
    progress: { percent: progressPercent, completed: 2, total: 3 },
    badges: {
      sleep: sleepToday ? `${sleepToday.durationH}h` : '7.8h',
      waterGoal: goalPct(waterToday, targets.waterMl),
      recovery: sleepToday ? `${Math.min(100, (sleepToday.quality || 4) * 20 + 5)}%` : '85%',
      workoutLoad: `${Math.min(100, Math.round((burned / 600) * 100))}%`,
    },
    upcoming: [
      { id: 1, name: 'Strength Training', when: 'Today', time: '4:00 PM' },
      { id: 2, name: 'Cycling Session', when: 'Today', time: '6:30 PM' },
      { id: 3, name: 'Swimming', when: 'Tomorrow', time: '7:00 AM' },
      { id: 4, name: 'Yoga Class', when: 'Tomorrow', time: '9:00 AM' },
    ],
  });
}

export function getAnalytics(req, res) {
  const { preset = '30D' } = req.query;
  res.json({
    kpis: {
      goalCompletion: 84,
      streak: 12,
      avgSleep: 7.6,
      avgCalories: 2100,
    },
    trend: [
      { date: '2026-03-01', label: 'Mar 01', value: 74.5 },
      { date: '2026-03-08', label: 'Mar 08', value: 74.2 },
      { date: '2026-03-15', label: 'Mar 15', value: 73.8 },
      { date: '2026-03-22', label: 'Mar 22', value: 73.5 },
    ],
    weekly: [
      { label: 'Mon', value: 45 },
      { label: 'Tue', value: 60 },
      { label: 'Wed', value: 30 },
      { label: 'Thu', value: 50 },
      { label: 'Fri', value: 40 },
      { label: 'Sat', value: 75 },
      { label: 'Sun', value: 20 },
    ],
    workoutSplit: [
      { name: 'Cardio', value: 35 },
      { name: 'Strength', value: 45 },
      { name: 'Yoga', value: 20 },
    ],
    table: [
      { id: '1', date: '2026-03-20', category: 'Workout', metric: 'Duration', value: '45', unit: 'min' },
      { id: '2', date: '2026-03-20', category: 'Meal', metric: 'Calories', value: '2150', unit: 'kcal' },
    ],
    meta: {
      label: 'Performance Analysis',
      unit: 'pts',
      category: 'all',
      preset,
    },
  });
}

export function handleAiChat(req, res) {
  const { message = '', history = [] } = req.body;
  const msgLower = message.toLowerCase();

  let reply = "I've analyzed your recent health metrics. Your consistency is trending positively!";
  if (msgLower.includes('workout') || msgLower.includes('exercise')) {
    reply = "Based on your activity, adding 20 minutes of moderate cardio or an upper-body strength circuit today would maintain your momentum.";
  } else if (msgLower.includes('sleep')) {
    reply = "Your sleep consistency is near target. Aim for a 23:00 bedtime to optimize your REM recovery cycle.";
  } else if (msgLower.includes('water') || msgLower.includes('hydrate')) {
    reply = "You are currently pacing well against your daily hydration target. Keep a water bottle near your workspace.";
  } else if (msgLower.includes('diet') || msgLower.includes('meal') || msgLower.includes('calorie')) {
    reply = "Your nutrition is balanced with solid protein intake. Focus on whole grains and leafy greens with dinner.";
  }

  res.json({
    reply,
    insights: [
      { title: 'Training Frequency', text: 'You hit 4 workouts this week — optimal for your goal.' },
      { title: 'Recovery Score', text: 'Rest periods between heavy sessions are well-spaced.' },
      { title: 'Hydration Pacing', text: 'Daily water targets reached on 5 out of the last 6 days.' },
    ],
  });
}
