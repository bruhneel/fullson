// Deterministic ~30-day mock dataset per user, held in a module-level store so CRUD from the
// tracker pages persists for the session (reload re-seeds). Shared by dashboard + Stage 7 modules.

function mulberry32(seed) {
  return function rng() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);

export const DAYS = 30;
const pad = (n) => String(n).padStart(2, '0');
export function isoDaysAgo(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const WORKOUT_TYPES = ['Cardio', 'Strength', 'Yoga', 'Cycling', 'Swimming', 'HIIT'];
const WORKOUT_NAMES = {
  Cardio: 'Morning Run',
  Strength: 'Upper Body',
  Yoga: 'Yoga Flow',
  Cycling: 'Cycling Session',
  Swimming: 'Swim Laps',
  HIIT: 'HIIT Circuit',
};
const MEALS = [
  { type: 'Breakfast', name: 'Oats & Berries' },
  { type: 'Lunch', name: 'Grilled Chicken Bowl' },
  { type: 'Dinner', name: 'Salmon & Greens' },
  { type: 'Snack', name: 'Protein Shake' },
];

let uid = 0;
const nextId = (p) => `${p}_${Date.now()}_${uid++}`;

function build(user) {
  if (!user.id.startsWith('u_male') && !user.id.startsWith('u_female')) {
    return { workouts: [], meals: [], water: [], sleep: [], weight: [], goals: [] };
  }

  const rng = mulberry32(hash(user.id));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const between = (lo, hi) => Math.round(lo + rng() * (hi - lo));

  const workouts = [];
  const meals = [];
  const water = [];
  const sleep = [];
  const weight = [];
  let w = user.weightKg;

  for (let d = DAYS - 1; d >= 0; d -= 1) {
    const date = isoDaysAgo(d);

    // Workout on ~70% of days
    if (rng() > 0.3) {
      const type = pick(WORKOUT_TYPES);
      workouts.push({
        id: nextId('w'),
        date,
        type,
        name: WORKOUT_NAMES[type],
        durationMin: between(20, 75),
        intensity: pick(['Low', 'Medium', 'High']),
        calories: between(120, 620),
      });
    }

    // 3–4 meals/day
    const mealCount = 3 + (rng() > 0.6 ? 1 : 0);
    for (let m = 0; m < mealCount; m += 1) {
      const meal = MEALS[m] ?? MEALS[3];
      meals.push({
        id: nextId('m'),
        date,
        type: meal.type,
        name: meal.name,
        calories: between(250, 720),
        proteinG: between(15, 45),
        carbsG: between(20, 80),
        fatG: between(8, 30),
      });
    }

    // Water total for the day (split into a couple of entries)
    const total = between(1500, 3200);
    water.push({ id: nextId('h'), date, amountMl: Math.round(total * 0.6) });
    water.push({ id: nextId('h'), date, amountMl: total - Math.round(total * 0.6) });

    // Sleep
    const dur = 6 + rng() * 2.4; // hours
    sleep.push({
      id: nextId('s'),
      date,
      bedtime: '23:00',
      wakeTime: `0${Math.max(5, Math.round(6 + rng() * 2))}:30`.slice(-5),
      durationH: Math.round(dur * 10) / 10,
      quality: between(2, 5),
    });

    // Weight every ~3 days, gently trending toward goal
    if (d % 3 === 0) {
      w += (rng() - 0.5) * 0.6;
      weight.push({ id: nextId('g'), date, weightKg: Math.round(w * 10) / 10 });
    }
  }

  // A spread of goals covering each computable type + one custom, with mixed deadlines so
  // the Goals page shows in-progress / completed / overdue states out of the box.
  const t = user.dailyTargets || {};
  const goals = [
    { id: nextId('goal'), type: 'weight', title: 'Reach target weight', targetValue: user.targetWeightKg ?? Math.round(user.weightKg - 3), unit: 'kg', deadline: isoDaysAgo(-40), createdAt: isoDaysAgo(20) },
    { id: nextId('goal'), type: 'workout_minutes', title: 'Weekly training volume', targetValue: 500, unit: 'min', deadline: isoDaysAgo(-6), createdAt: isoDaysAgo(7) },
    { id: nextId('goal'), type: 'workout_sessions', title: 'Complete 20 sessions', targetValue: 20, unit: 'sessions', deadline: isoDaysAgo(-25), createdAt: isoDaysAgo(20) },
    { id: nextId('goal'), type: 'water', title: 'Hit hydration target', targetValue: t.waterMl ?? 2500, unit: 'ml', deadline: isoDaysAgo(-15), createdAt: isoDaysAgo(14) },
    { id: nextId('goal'), type: 'sleep', title: 'Sleep well nightly', targetValue: t.sleepHours ?? 8, unit: 'h', deadline: isoDaysAgo(3), createdAt: isoDaysAgo(20) },
    { id: nextId('goal'), type: 'custom', title: 'Meditate 30 days', targetValue: 30, unit: 'days', current: 22, deadline: isoDaysAgo(-12), createdAt: isoDaysAgo(18) },
  ];

  return { workouts, meals, water, sleep, weight, goals };
}

const store = new Map();
export function getStore(user) {
  if (!store.has(user.id)) store.set(user.id, build(user));
  return store.get(user.id);
}
export { nextId };
