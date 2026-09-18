import { isoDaysAgo } from '../utils/dates.js';
import { exercises as library } from './exercises.js';

// Deterministic per-user generator: ~8 weeks of progressive strength sessions on a PPL split,
// cardio, meals, water, sleep, weight and a spread of goals. Ported from client/src/mocks/seed.js.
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
const musclesOf = (name) => library.find((e) => e.name === name)?.muscles || [];
const pad = (n) => String(n).padStart(2, '0');

export const DAYS = 56;

const ex = (name, sets, reps, targetKg, extra = {}) => ({
  name, muscles: musclesOf(name), sets, reps, targetKg, targetReps: Number(String(reps).split('-')[0]), restSec: 90, ...extra,
});

export function buildRoutines(scale) {
  const k = (n) => Math.round(n * scale * 2) / 2;
  return [
    {
      name: 'Push Pull Legs', source: 'user', goal: 'Hypertrophy', daysPerWeek: 6, equipment: 'Full gym', durationMin: 65,
      days: [
        { name: 'Push Day', muscles: ['Chest', 'Delts', 'Triceps'], exercises: [
          ex('Barbell Incline Bench Press', 4, '8', k(80), { warmup: true, rpe: 8.5, restSec: 120 }),
          ex('Dumbbell Seated Overhead Press', 4, '8', k(24), { warmup: true }),
          ex('Cable Lateral Raises', 3, '12-15', k(12.5), { restSec: 60 }),
          ex('Weighted Dips', 3, '8-10', k(15)),
          ex('Triceps Rope Pushdown', 3, '12', k(25), { restSec: 60 }),
        ] },
        { name: 'Pull Day', muscles: ['Back', 'Biceps'], exercises: [
          ex('Barbell Row', 4, '8', k(70), { warmup: true, restSec: 120 }),
          ex('Lat Pulldown', 3, '10-12', k(55)),
          ex('Seated Cable Row', 3, '10', k(50)),
          ex('Face Pulls', 3, '15', k(20), { restSec: 60 }),
          ex('Dumbbell Curls', 3, '12', k(14), { restSec: 60 }),
        ] },
        { name: 'Legs & Core', muscles: ['Quads', 'Hamstrings', 'Core'], exercises: [
          ex('Back Squat', 4, '6-8', k(100), { warmup: true, rpe: 8, restSec: 180 }),
          ex('Romanian Deadlift', 3, '8-10', k(80), { restSec: 120 }),
          ex('Leg Press', 3, '12', k(140)),
          ex('Hanging Leg Raise', 3, '12', 0, { restSec: 60 }),
        ] },
      ],
    },
    {
      name: '4-Day Upper/Lower Split', source: 'ai', goal: 'Hypertrophy & Progressive Overload', daysPerWeek: 4, equipment: 'Full gym', durationMin: 60,
      days: [
        { name: 'Upper A', muscles: ['Chest', 'Back', 'Shoulders'], exercises: [
          ex('Barbell Bench Press', 4, '6-8', k(85), { warmup: true, rpe: 8, restSec: 150 }),
          ex('Pendlay Barbell Row', 4, '8', k(70), { restSec: 120 }),
          ex('Incline Dumbbell Press', 3, '10-12', k(28)),
          ex('Standing Overhead Press', 3, '8-10', k(45)),
        ] },
        { name: 'Lower A', muscles: ['Quads', 'Posterior Chain'], exercises: [
          ex('Back Squat', 3, '5', k(105), { warmup: true, rpe: 8, restSec: 180 }),
          ex('Romanian Deadlift', 3, '8', k(85), { restSec: 120 }),
          ex('Bulgarian Split Squat', 3, '10', k(16)),
        ] },
        { name: 'Upper B', muscles: ['Shoulders', 'Back', 'Arms'], exercises: [
          ex('Standing Overhead Press', 4, '6', k(47.5), { warmup: true, restSec: 150 }),
          ex('Weighted Chin-ups', 3, '8', k(10), { restSec: 120 }),
          ex('Cable Lateral Raises', 3, '12-15', k(12.5), { restSec: 60 }),
        ] },
        { name: 'Lower B', muscles: ['Hamstrings', 'Calves'], exercises: [
          ex('Conventional Deadlift', 3, '4', k(130), { warmup: true, rpe: 8.5, restSec: 180 }),
          ex('Leg Press', 3, '10', k(150)),
          ex('Hamstring Curls', 3, '12', k(40), { restSec: 60 }),
          ex('Standing Calf Raise', 4, '15', k(60), { restSec: 60 }),
        ] },
      ],
    },
  ];
}

// Completed strength log for a routine day; loads ramp from ~85% to 100% of target over the 8 weeks.
function strengthLog(day, rng, ageDays) {
  const ramp = 0.85 + 0.15 * ((DAYS - ageDays) / DAYS);
  return day.exercises.map((e) => ({
    name: e.name,
    muscles: e.muscles,
    sets: Array.from({ length: e.sets }, (_, i) => {
      const warm = i === 0 && e.warmup;
      const weightKg = Math.round(e.targetKg * (warm ? 0.6 : ramp) * 2) / 2;
      return { type: warm ? 'warmup' : 'normal', weightKg, reps: e.targetReps + (warm ? 2 : Math.round(rng() * 2) - 1), done: true };
    }),
  }));
}

const CARDIO = ['Running', 'Cycling', 'Swimming', 'Yoga', 'HIIT'];
const CARDIO_NAME = { Running: 'Morning Run', Cycling: 'Cycling Session', Swimming: 'Swim Laps', Yoga: 'Yoga Flow', HIIT: 'HIIT Circuit' };
const MEALS = [
  { type: 'Breakfast', name: 'Oats & Berries' },
  { type: 'Lunch', name: 'Grilled Chicken Bowl' },
  { type: 'Dinner', name: 'Salmon & Greens' },
  { type: 'Snack', name: 'Protein Shake' },
];

export function buildDemoData(user, routineDocs) {
  const rng = mulberry32(hash(user.email));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const between = (lo, hi) => Math.round(lo + rng() * (hi - lo));
  const ppl = routineDocs.find((r) => r.source === 'user');
  const ul = routineDocs.find((r) => r.source === 'ai');

  const sessions = [];
  const meals = [];
  const water = [];
  const sleep = [];
  const weight = [];
  let w = user.weightKg + (user.targetWeightKg > user.weightKg ? -2.5 : 2.5); // 8 weeks ago, drifting toward target
  let pplDay = 0;
  let ulDay = 0;

  for (let d = DAYS - 1; d >= 0; d -= 1) {
    const date = isoDaysAgo(d);
    const dow = new Date(`${date}T00:00:00`).getDay(); // 0 = Sun
    const base = { userId: user._id, date, startTime: `${pad(pick([6, 7, 17, 18, 19]))}:${pick(['00', '15', '30'])}`, rpe: between(5, 9) };

    // Strength: Mon/Wed/Fri on PPL for the first 5 weeks, then the AI Upper/Lower split Mon/Tue/Thu/Fri.
    const onUL = d < 21;
    if (!onUL && [1, 3, 5].includes(dow)) {
      const day = ppl.days[pplDay % ppl.days.length];
      pplDay += 1;
      sessions.push({ ...base, type: 'Strength', name: day.name, durationMin: between(50, 75), intensity: pick(['Medium', 'High']), calories: between(280, 420), routineId: ppl.id, dayId: day.id, exercises: strengthLog(day, rng, d) });
    } else if (onUL && [1, 2, 4, 5].includes(dow)) {
      const day = ul.days[ulDay % ul.days.length];
      ulDay += 1;
      sessions.push({ ...base, type: 'Strength', name: day.name, durationMin: between(50, 70), intensity: pick(['Medium', 'High']), calories: between(280, 420), routineId: ul.id, dayId: day.id, exercises: strengthLog(day, rng, d) });
    } else if ([0, 6].includes(dow) || rng() > 0.6) {
      const type = pick(CARDIO);
      const s = { ...base, type, name: CARDIO_NAME[type], durationMin: between(25, 60), intensity: pick(['Low', 'Medium', 'High']), calories: between(150, 550) };
      if (type === 'Running') s.distanceM = between(3, 12) * 1000;
      if (type === 'Cycling') s.distanceM = between(10, 40) * 1000;
      if (type === 'Swimming') { s.laps = between(16, 40); s.distanceM = s.laps * 50; }
      sessions.push(s);
    }

    const mealCount = 3 + (rng() > 0.6 ? 1 : 0);
    for (let m = 0; m < mealCount; m += 1) {
      const meal = MEALS[m] ?? MEALS[3];
      meals.push({ userId: user._id, date, type: meal.type, name: meal.name, calories: between(250, 720), proteinG: between(15, 45), carbsG: between(20, 80), fatG: between(8, 30) });
    }

    const total = between(1500, 3200);
    water.push({ userId: user._id, date, amountMl: Math.round(total * 0.6) }, { userId: user._id, date, amountMl: total - Math.round(total * 0.6) });

    const wakeH = Math.max(5, Math.round(6 + rng() * 2));
    sleep.push({ userId: user._id, date, bedtime: pick(['22:30', '23:00', '23:30']), wakeTime: `${pad(wakeH)}:30`, quality: between(2, 5) });

    if (d % 3 === 0) {
      w += (user.targetWeightKg - w) * 0.08 + (rng() - 0.5) * 0.5;
      weight.push({ userId: user._id, date, weightKg: Math.round(w * 10) / 10 });
    }
  }

  const t = user.dailyTargets || {};
  const goals = [
    { type: 'weight', title: 'Reach target weight', targetValue: user.targetWeightKg, unit: 'kg', deadline: isoDaysAgo(-40), createdAt: isoDaysAgo(20) },
    { type: 'workout_minutes', title: 'Weekly training volume', targetValue: 500, unit: 'min', deadline: isoDaysAgo(-6), createdAt: isoDaysAgo(7) },
    { type: 'workout_sessions', title: 'Complete 20 sessions', targetValue: 20, unit: 'sessions', deadline: isoDaysAgo(-25), createdAt: isoDaysAgo(40) },
    { type: 'water', title: 'Hit hydration target', targetValue: t.waterMl ?? 2500, unit: 'ml', deadline: isoDaysAgo(-15), createdAt: isoDaysAgo(14) },
    { type: 'sleep', title: 'Sleep 9h nightly', targetValue: 9, unit: 'h', deadline: isoDaysAgo(3), createdAt: isoDaysAgo(20) },
    { type: 'custom', title: 'Meditate 30 days', targetValue: 30, unit: 'days', current: 22, deadline: isoDaysAgo(-12), createdAt: isoDaysAgo(18) },
  ].map((g) => ({ ...g, userId: user._id }));

  return { sessions, meals, water, sleep, weight, goals };
}
