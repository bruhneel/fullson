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
  const consumed = sum(todaysMeals, 'calories');
  const burned = sum(onDay(workouts, today), 'calories');
  const waterToday = sum(onDay(water, today), 'amountMl');
  const sleepToday = onDay(sleep, today)[0];
  const latestWeight = weight[weight.length - 1]?.weightKg ?? user.weightKg ?? 0;

  const nutritionBars = Array.from({ length: 14 }, (_, i) => {
    const iso = isoDaysAgo(13 - i);
    const dayCal = sum(onDay(meals, iso), 'calories');
    return { label: weekday(iso), value: dayCal };
  });

  const activity = Array.from({ length: 7 }, (_, i) => {
    const iso = isoDaysAgo(6 - i);
    const dayMin = sum(onDay(workouts, iso), 'durationMin');
    return { label: weekday(iso), value: dayMin };
  });

  const goalsCompleted = goals.filter((g) => g.status === 'completed').length;
  const progressPercent = goals.length > 0 ? Math.round(goals.reduce((a, g) => a + (g.progress || 0), 0) / goals.length) : 0;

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
    steps: { value: burned > 0 ? Math.round(burned * 15) : 0, goal: STEP_GOAL },
    activity,
    progress: { percent: progressPercent, completed: goalsCompleted, total: goals.length },
    badges: {
      sleep: sleepToday ? `${sleepToday.durationH}h` : '—',
      waterGoal: goalPct(waterToday, targets.waterMl),
      recovery: sleepToday ? `${Math.min(100, (sleepToday.quality || 4) * 20 + 5)}%` : '—',
      workoutLoad: `${Math.min(100, Math.round((burned / 600) * 100))}%`,
    },
    upcoming: [],
  });
}

export function getAnalytics(req, res) {
  const { preset = '30D', category = 'all', workoutType = '' } = req.query;
  const userId = req.user.id;
  const data = {
    workouts: store.getItems('workouts', userId),
    meals: store.getItems('meals', userId),
    water: store.getItems('water', userId),
    sleep: store.getItems('sleep', userId),
    weight: store.getItems('weight', userId),
  };

  const PRESET_DAYS = { '7D': 7, '30D': 30, '90D': 90 };
  const daysCount = PRESET_DAYS[preset] || 30;
  const from = isoDaysAgo(daysCount - 1);
  const to = isoDaysAgo(0);

  const inRange = (iso) => iso >= from && iso <= to;
  const wkFilter = (w) => !workoutType || w.type === workoutType;

  const dayVal = (cat, iso) => {
    if (cat === 'all' || cat === 'workout') return sum(data.workouts.filter(w => w.date === iso && wkFilter(w)), 'durationMin');
    if (cat === 'meal') return sum(data.meals.filter(w => w.date === iso), 'calories');
    if (cat === 'water') return sum(data.water.filter(w => w.date === iso), 'amountMl');
    if (cat === 'sleep') return data.sleep.find(w => w.date === iso)?.durationH || 0;
    if (cat === 'weight') return data.weight.find(w => w.date === iso)?.weightKg || null;
    return 0;
  };

  const listDays = (f, t) => {
    const out = [];
    const d = new Date(`${f}T00:00:00`);
    const end = new Date(`${t}T00:00:00`);
    const p = (x) => String(x).padStart(2, '0');
    while (d <= end) {
      out.push(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`);
      d.setDate(d.getDate() + 1);
    }
    return out;
  };
  const days = listDays(from, to);

  const fmtDate = (iso) => {
    const d = new Date(`${iso}T00:00:00`);
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
  };
  
  const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
  const mean = (arr, key) => (arr.length ? sum(arr, key) / arr.length : 0);

  const trend = days.map((iso) => ({ date: iso, label: fmtDate(iso), value: dayVal(category, iso) }));

  const weekly = [];
  for (let i = 0; i < days.length; i += 7) {
    const chunk = days.slice(i, i + 7);
    weekly.push({ label: fmtDate(chunk[0]), value: round(chunk.reduce((a, iso) => a + (dayVal(category, iso) || 0), 0)) });
  }

  const rangeWorkouts = data.workouts.filter((w) => inRange(w.date) && wkFilter(w));
  const WORKOUT_TYPES = ['Cardio', 'Strength', 'Yoga', 'Cycling', 'Swimming', 'HIIT'];
  const workoutSplit = WORKOUT_TYPES
    .map((t) => ({ name: t, value: rangeWorkouts.filter((w) => w.type === t).length }))
    .filter((d) => d.value > 0);

  const rows = [];
  const push = (arr, cat, metric, value, unit) =>
    arr.filter((x) => inRange(x.date)).forEach((x) => rows.push({ id: x.id, date: x.date, category: cat, metric: metric(x), value: value(x), unit }));
  if (category === 'all' || category === 'workout') push(data.workouts.filter(wkFilter), 'Workout', (x) => `${x.name} · ${x.type}`, (x) => x.durationMin, 'min');
  if (category === 'all' || category === 'meal') push(data.meals, 'Meal', (x) => `${x.name} · ${x.type}`, (x) => x.calories, 'kcal');
  if (category === 'all' || category === 'water') push(data.water, 'Water', () => 'Intake', (x) => x.amountMl, 'ml');
  if (category === 'all' || category === 'sleep') push(data.sleep, 'Sleep', () => 'Night', (x) => x.durationH, 'h');
  if (category === 'all' || category === 'weight') push(data.weight, 'Weight', () => 'Body weight', (x) => x.weightKg, 'kg');
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  let streak = 0;
  for (let i = 0; i < 400; i += 1) {
    const iso = isoDaysAgo(i);
    if ([data.workouts, data.meals, data.water, data.sleep, data.weight].some((arr) => arr.some((x) => x.date === iso))) streak += 1;
    else break;
  }

  const goals = store.getItems('goals', userId);
  const goalCompletion = goals.length ? round(goals.reduce((a, g) => a + (g.progress || 0), 0) / goals.length) : 0;
  const sleepInRange = data.sleep.filter((x) => inRange(x.date));
  const mealDays = new Set(data.meals.filter((x) => inRange(x.date)).map((x) => x.date));
  const avgCalories = mealDays.size ? round(sum(data.meals.filter((x) => inRange(x.date)), 'calories') / mealDays.size) : 0;

  const CATEGORY_META = {
    all: { label: 'Active minutes', unit: 'min' },
    workout: { label: 'Workout minutes', unit: 'min' },
    meal: { label: 'Calories', unit: 'kcal' },
    water: { label: 'Water', unit: 'ml' },
    sleep: { label: 'Sleep', unit: 'h' },
    weight: { label: 'Weight', unit: 'kg' },
  };

  res.json({
    kpis: {
      goalCompletion,
      streak,
      avgSleep: round(mean(sleepInRange, 'durationH'), 1),
      avgCalories,
    },
    trend,
    weekly,
    workoutSplit,
    table: rows,
    meta: { ...(CATEGORY_META[category] || CATEGORY_META.all), category, from, to },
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
