import { z } from 'zod';

// Local calendar date (YYYY-MM-DD). toISOString() would give the UTC date, which is yesterday
// for users east of UTC until midday — logs then land on the wrong day and 'today' totals read 0.
const pad = (n) => String(n).padStart(2, '0');
export const localISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => localISO(new Date());

// Shared field builders
const dateNotFuture = z
  .string()
  .min(1, 'Date is required')
  .refine((v) => v <= todayISO(), 'Date cannot be in the future');

const num = (required, min, max, { int = false, minMsg, maxMsg } = {}) =>
  z.preprocess(
    (v) => (v === '' || v == null ? undefined : v),
    (int
      ? z.coerce.number({ invalid_type_error: required }).int('Whole number')
      : z.coerce.number({ invalid_type_error: required })
    )
      .min(min, minMsg || `Min ${min}`)
      .max(max, maxMsg || `Max ${max}`),
  );

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const time = (label) =>
  z.string().min(1, `${label} is required`).regex(TIME_RE, 'Use HH:MM (24h)');

export const WORKOUT_TYPES = ['Strength', 'Cardio', 'Cycling', 'Running', 'Swimming', 'Yoga', 'HIIT', 'Sports', 'Other'];
export const INTENSITIES = ['Low', 'Medium', 'High'];
export const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

const notes = z.string().max(280, 'Keep notes under 280 characters').optional();

const optionalNum = (min, max, opts) => z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  (opts?.int ? z.coerce.number().int('Whole number') : z.coerce.number()).min(min, `Min ${min}`).max(max, `Max ${max}`).optional(),
);

// Cardio / non-strength session form (/workouts/new/:activityType). Distance is entered in km
// for Running/Cycling and m for Swimming; the page normalises to distanceM before saving.
export const cardioSessionSchema = z.object({
  date: dateNotFuture,
  startTime: time('Start time'),
  type: z.enum(WORKOUT_TYPES, { errorMap: () => ({ message: 'Select a type' }) }),
  durationMin: num('Duration is required', 1, 600),
  intensity: z.enum(INTENSITIES, { errorMap: () => ({ message: 'Pick an intensity' }) }),
  calories: num('Calories is required', 0, 5000),
  rpe: num('RPE is required', 1, 10, { int: true }),
  distanceKm: optionalNum(0, 100),
  distanceM: optionalNum(0, 100000),
  laps: optionalNum(0, 500, { int: true }),
  notes,
});

// One strength set, validated in kg regardless of the display unit.
export const setSchema = z.object({
  weightKg: z.number().min(0, 'Min 0 kg').max(500, 'Max 500 kg (1100 lbs)'),
  reps: z.number().int('Whole reps').min(1, 'Min 1 rep').max(100, 'Max 100 reps'),
});

export const mealSchema = z.object({
  date: dateNotFuture,
  type: z.enum(MEAL_TYPES, { errorMap: () => ({ message: 'Select a type' }) }),
  name: z.string().min(1, 'Name is required'),
  calories: num('Calories is required', 0, 10000),
  proteinG: num('Protein is required', 0, 1000),
  carbsG: num('Carbs is required', 0, 1000),
  fatG: num('Fat is required', 0, 1000),
});

export const waterSchema = z.object({
  date: dateNotFuture,
  amountMl: num('Amount is required', 1, 5000),
});

export const sleepSchema = z.object({
  date: dateNotFuture,
  bedtime: time('Bedtime'),
  wakeTime: time('Wake time'),
  quality: num('Quality is required', 1, 5, { int: true, minMsg: 'Min 1', maxMsg: 'Max 5' }),
  notes,
});

export const weightSchema = z.object({
  date: dateNotFuture,
  weightKg: num('Weight is required', 30, 300),
});

// ── Goals ────────────────────────────────────────────────────────────────
export const GOAL_TYPES = [
  { value: 'weight', label: 'Weight', unit: 'kg' },
  { value: 'workout_minutes', label: 'Workout minutes', unit: 'min' },
  { value: 'workout_sessions', label: 'Workout sessions', unit: 'sessions' },
  { value: 'calories', label: 'Calories', unit: 'kcal' },
  { value: 'water', label: 'Water', unit: 'ml' },
  { value: 'sleep', label: 'Sleep', unit: 'h' },
  { value: 'custom', label: 'Custom', unit: '' },
];
const GOAL_TYPE_VALUES = GOAL_TYPES.map((g) => g.value);
const numOptional = z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  z.coerce.number().min(0, 'Min 0').optional(),
);

export const goalSchema = z.object({
  type: z.enum(GOAL_TYPE_VALUES, { errorMap: () => ({ message: 'Select a type' }) }),
  title: z.string().min(2, 'Title is required'),
  targetValue: num('Target is required', 0.1, 1000000),
  unit: z.string().min(1, 'Unit is required'),
  current: numOptional, // manual current value (custom goals)
  deadline: z.string().min(1, 'Deadline is required'),
});

// Create requires a future deadline; editing an existing (possibly overdue) goal does not.
export const goalCreateSchema = goalSchema.refine((d) => d.deadline > todayISO(), {
  path: ['deadline'],
  message: 'Deadline must be in the future',
});

// Sleep duration in hours from bedtime→wake, handling the past-midnight wrap.
export function computeSleepDuration(bedtime, wakeTime) {
  if (!TIME_RE.test(bedtime || '') || !TIME_RE.test(wakeTime || '')) return null;
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  let mins = wh * 60 + wm - (bh * 60 + bm);
  if (mins <= 0) mins += 24 * 60;
  return Math.round((mins / 60) * 10) / 10;
}
