import { isDemoUser, readJson, writeJson } from './storage.js';
import { DATA_CHANGED } from '../utils/session.js';

// Only demo accounts receive generated history. All stores persist by user ID.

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

const WORKOUT_TYPES = ['Cardio', 'Strength', 'Yoga', 'Cycling', 'Swimming', 'HIIT', 'Running'];
const WORKOUT_NAMES = {
  Cardio: 'Morning Cardio',
  Strength: 'Upper Body',
  Yoga: 'Yoga Flow',
  Cycling: 'Cycling Session',
  Swimming: 'Swim Laps',
  HIIT: 'HIIT Circuit',
  Running: 'Morning Run',
};

// Seed routines: one user-made PPL, one AI-generated Upper/Lower. Exercises carry the target
// weight (kg) + reps used to pre-fill the Active Workout table.
const ex = (name, muscles, sets, reps, targetKg, extra = {}) => ({ name, muscles, sets, reps, targetKg, targetReps: Number(String(reps).split('-')[0]), ...extra });
function buildRoutines(scale) {
  const k = (n) => Math.round(n * scale * 2) / 2;
  return [
    {
      id: nextId('rt'), name: 'Push Pull Legs', source: 'user', goal: 'Hypertrophy', daysPerWeek: 6, equipment: 'Full gym', durationMin: 65,
      createdAt: isoDaysAgo(40),
      days: [
        { id: nextId('day'), name: 'Push Day', muscles: ['Chest', 'Delts', 'Triceps'], exercises: [
          ex('Barbell Incline Bench Press', ['Chest', 'Anterior Deltoid', 'Triceps'], 4, '8', k(80), { warmup: true, rpe: 8.5 }),
          ex('Dumbbell Seated Overhead Press', ['Anterior Delts', 'Lateral Delts'], 4, '8', k(24), { warmup: true }),
          ex('Cable Lateral Raises', ['Lateral Deltoids'], 3, '12-15', k(12.5)),
          ex('Weighted Dips', ['Triceps', 'Lower Chest'], 3, '8-10', k(15)),
          ex('Triceps Rope Pushdown', ['Triceps'], 3, '12', k(25)),
        ] },
        { id: nextId('day'), name: 'Pull Day', muscles: ['Back', 'Biceps'], exercises: [
          ex('Barbell Row', ['Lats', 'Upper Back'], 4, '8', k(70), { warmup: true }),
          ex('Lat Pulldown', ['Lats'], 3, '10-12', k(55)),
          ex('Seated Cable Row', ['Upper Back'], 3, '10', k(50)),
          ex('Face Pulls', ['Rear Delts'], 3, '15', k(20)),
          ex('Dumbbell Curls', ['Biceps'], 3, '12', k(14)),
        ] },
        { id: nextId('day'), name: 'Legs & Core', muscles: ['Quads', 'Hamstrings', 'Core'], exercises: [
          ex('Back Squat', ['Quads', 'Glutes'], 4, '6-8', k(100), { warmup: true, rpe: 8 }),
          ex('Romanian Deadlift', ['Hamstrings', 'Glutes'], 3, '8-10', k(80)),
          ex('Leg Press', ['Quads'], 3, '12', k(140)),
          ex('Hanging Leg Raise', ['Core'], 3, '12', 0),
        ] },
      ],
    },
    {
      id: nextId('rt'), name: '4-Day Upper/Lower Split', source: 'ai', goal: 'Hypertrophy & Progressive Overload', daysPerWeek: 4, equipment: 'Full gym', durationMin: 60,
      createdAt: isoDaysAgo(12),
      days: [
        { id: nextId('day'), name: 'Upper A', muscles: ['Chest', 'Back', 'Shoulders'], exercises: [
          ex('Barbell Bench Press', ['Chest', 'Triceps'], 4, '6-8', k(85), { warmup: true, rpe: 8 }),
          ex('Pendlay Barbell Row', ['Upper Back'], 4, '8', k(70)),
          ex('Incline Dumbbell Press', ['Upper Chest'], 3, '10-12', k(28)),
          ex('Standing Overhead Press', ['Shoulders'], 3, '8-10', k(45)),
        ] },
        { id: nextId('day'), name: 'Lower A', muscles: ['Quads', 'Posterior Chain'], exercises: [
          ex('Back Squat', ['Quads', 'Glutes'], 3, '5', k(105), { warmup: true, rpe: 8 }),
          ex('Romanian Deadlift', ['Hamstrings', 'Glutes'], 3, '8', k(85)),
          ex('Bulgarian Split Squat', ['Quads', 'Glutes'], 3, '10', k(16)),
        ] },
        { id: nextId('day'), name: 'Upper B', muscles: ['Shoulders', 'Back', 'Arms'], exercises: [
          ex('Standing Overhead Press', ['Shoulders'], 4, '6', k(47.5), { warmup: true }),
          ex('Weighted Chin-ups', ['Lats', 'Biceps'], 3, '8', k(10)),
          ex('Cable Lateral Raises', ['Lateral Deltoids'], 3, '12-15', k(12.5)),
        ] },
        { id: nextId('day'), name: 'Lower B', muscles: ['Hamstrings', 'Calves'], exercises: [
          ex('Conventional Deadlift', ['Posterior Chain'], 3, '4', k(130), { warmup: true, rpe: 8.5 }),
          ex('Leg Press', ['Quads'], 3, '10', k(150)),
          ex('Hamstring Curls', ['Hamstrings'], 3, '12', k(40)),
          ex('Standing Calf Raise', ['Calves'], 4, '15', k(60)),
        ] },
      ],
    },
  ];
}

// A completed strength log for a routine day: every set done, a little progression over time.
function strengthLog(day, rng, ageDays) {
  const drift = 1 - ageDays * 0.004; // older sessions slightly lighter
  const exercises = day.exercises.map((e) => ({
    name: e.name,
    muscles: e.muscles,
    sets: Array.from({ length: e.sets }, (_, i) => {
      const warm = i === 0 && e.warmup;
      const weightKg = Math.round((e.targetKg * (warm ? 0.7 : drift)) * 2) / 2;
      return { type: warm ? 'warmup' : 'normal', weightKg, reps: e.targetReps + (warm ? 2 : Math.round(rng() * 2) - 1), done: true };
    }),
  }));
  const volume = exercises.reduce((a, x) => a + x.sets.reduce((b, s) => b + s.weightKg * s.reps, 0), 0);
  return { exercises, volumeKg: Math.round(volume), totalSets: exercises.reduce((a, x) => a + x.sets.length, 0) };
}
const MEALS = [
  { type: 'Breakfast', name: 'Oats & Berries' },
  { type: 'Lunch', name: 'Grilled Chicken Bowl' },
  { type: 'Dinner', name: 'Salmon & Greens' },
  { type: 'Snack', name: 'Protein Shake' },
];

let uid = 0;
const nextId = (p) => `${p}_${Date.now()}_${uid++}`;

function build(user) {
  const rng = mulberry32(hash(user.id));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const between = (lo, hi) => Math.round(lo + rng() * (hi - lo));

  const workouts = [];
  const meals = [];
  const water = [];
  const sleep = [];
  const weight = [];
  let w = user.weightKg;
  const routines = buildRoutines(user.gender === 'female' ? 0.6 : 1);
  const ppl = routines[0];
  let pplDay = 0;

  for (let d = DAYS - 1; d >= 0; d -= 1) {
    const date = isoDaysAgo(d);

    // Workout on ~70% of days
    if (rng() > 0.3) {
      const type = pick(WORKOUT_TYPES);
      const base = {
        id: nextId('w'),
        date,
        type,
        name: WORKOUT_NAMES[type],
        startTime: `${String(between(6, 19)).padStart(2, '0')}:${pick(['00', '15', '30', '45'])}`,
        durationMin: between(20, 75),
        intensity: pick(['Low', 'Medium', 'High']),
        calories: between(120, 620),
        rpe: between(4, 9),
      };
      if (type === 'Strength') {
        const day = ppl.days[pplDay % ppl.days.length];
        pplDay += 1;
        workouts.push({ ...base, name: day.name, routineId: ppl.id, dayId: day.id, ...strengthLog(day, rng, d) });
      } else if (type === 'Running' || type === 'Cycling') {
        workouts.push({ ...base, distanceM: between(3, type === 'Cycling' ? 40 : 12) * 1000 });
      } else if (type === 'Swimming') {
        const laps = between(16, 40);
        workouts.push({ ...base, laps, distanceM: laps * 50 });
      } else {
        workouts.push(base);
      }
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

  return { workouts, meals, water, sleep, weight, goals, routines };
}

const storeKey = (user) => `vitalsync_data:${user.id}`;
const emptyStore = () => ({ workouts: [], meals: [], water: [], sleep: [], weight: [], goals: [], routines: [], history: [] });
export function getStore(user) {
  if (!user?.id) throw new Error('Not signed in.');
  const saved = readJson(storeKey(user), null);
  if (saved) return { ...emptyStore(), ...saved };
  const data = { ...emptyStore(), ...(isDemoUser(user) ? build(user) : {}) };
  writeJson(storeKey(user), data);
  return data;
}
export function saveStore(user, data) {
  writeJson(storeKey(user), data);
  window.dispatchEvent(new Event(DATA_CHANGED));
}
export { nextId };
