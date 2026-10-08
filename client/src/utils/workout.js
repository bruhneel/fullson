import { userStorageKey } from './session.js';
import {
  Activity, Bike, Dumbbell, Flower2, Footprints, HeartPulse, Trophy, Waves, Zap,
} from 'lucide-react';

// Activity catalogue for the Start New Session grid + cardio form. `metric` names the one
// type-specific field the cardio form shows (null = none).
export const ACTIVITIES = [
  { type: 'Strength', label: 'Strength', descriptor: 'Set-based', icon: Dumbbell, metric: null, strength: true },
  { type: 'Cardio', label: 'Cardio', descriptor: 'Duration & Effort', icon: HeartPulse, metric: null },
  { type: 'Cycling', label: 'Cycling', descriptor: 'Distance & Pace', icon: Bike, metric: 'km' },
  { type: 'Running', label: 'Running', descriptor: 'Pace & Cadence', icon: Footprints, metric: 'km' },
  { type: 'Swimming', label: 'Swimming', descriptor: 'Laps & Distance', icon: Waves, metric: 'swim' },
  { type: 'Yoga', label: 'Yoga & Flow', descriptor: 'Flexibility', icon: Flower2, metric: null },
  { type: 'HIIT', label: 'HIIT', descriptor: 'Interval Rounds', icon: Zap, metric: null },
  { type: 'Sports', label: 'Sports', descriptor: 'Match Play', icon: Trophy, metric: null },
  { type: 'Other', label: 'Other', descriptor: 'Manual Entry', icon: Activity, metric: null },
];
export const ACTIVITY_BY_TYPE = Object.fromEntries(ACTIVITIES.map((a) => [a.type, a]));
export const TYPE_ICON = Object.fromEntries(ACTIVITIES.map((a) => [a.type, a.icon]));

// ── Units ─────────────────────────────────────────────────────────────────
export const LBS_PER_KG = 2.20462;
export const UNITS = ['kg', 'lbs'];
const round1 = (n) => Math.round(n * 10) / 10;
export const fromKg = (kg, unit) => (kg == null ? null : round1(unit === 'lbs' ? kg * LBS_PER_KG : kg));
export const toKg = (v, unit) => (v == null || v === '' ? null : unit === 'lbs' ? Number(v) / LBS_PER_KG : Number(v));
export const fmtWeight = (kg, unit) => (kg == null ? '—' : `${fromKg(kg, unit).toLocaleString()} ${unit}`);

// ── Calories ──────────────────────────────────────────────────────────────
// MET × body weight (kg) × hours. Rough; the user can overwrite the field.
const MET = { Low: 3, Medium: 6, High: 9 };
export function estimateCalories(durationMin, intensity, weightKg) {
  if (!durationMin || !intensity || !weightKg) return null;
  return Math.round((MET[intensity] || 6) * weightKg * (durationMin / 60));
}

// ── RPE ───────────────────────────────────────────────────────────────────
export function rpeLabel(n) {
  if (n <= 2) return 'Very gentle';
  if (n <= 4) return 'Easy';
  if (n <= 5) return 'Moderate';
  if (n <= 7) return 'Moderate to Hard';
  if (n <= 9) return 'Hard';
  return 'Absolute limit';
}

// ── Time ──────────────────────────────────────────────────────────────────
export const nowHHMM = () => new Date().toTimeString().slice(0, 5);
export function fmtElapsed(sec) {
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, '0');
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

// ── Strength session helpers ──────────────────────────────────────────────
export const SET_TYPES = { normal: '—', warmup: 'W', drop: 'D' };
export const SET_TYPE_LABEL = { normal: 'Normal', warmup: 'Warm-up', drop: 'Drop set' };

export const volumeKg = (exercises = []) =>
  Math.round(exercises.reduce((a, ex) => a + ex.sets.reduce((b, s) => (s.done ? b + (s.weightKg || 0) * (s.reps || 0) : b), 0), 0));
export const countSets = (exercises = [], onlyDone = false) =>
  exercises.reduce((a, ex) => a + ex.sets.filter((s) => !onlyDone || s.done).length, 0);
export const maxWeightKg = (ex) => ex.sets.reduce((m, s) => (s.done && s.weightKg > m ? s.weightKg : m), 0);

// Best previous set per exercise name across saved strength sessions (for "Previous" + PRs).
export function previousByExercise(sessions = []) {
  const out = {};
  sessions
    .filter((s) => Array.isArray(s.exercises))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .forEach((s) => s.exercises.forEach((ex) => {
      if (out[ex.name]) return;
      const done = ex.sets.filter((x) => x.done && x.weightKg != null);
      if (!done.length) return;
      const best = done.reduce((m, x) => (x.weightKg > m.weightKg ? x : m), done[0]);
      out[ex.name] = { weightKg: best.weightKg, reps: best.reps, sets: done.map((x) => ({ weightKg: x.weightKg, reps: x.reps })) };
    }));
  return out;
}

// ── In-progress session (localStorage) ────────────────────────────────────
export const ACTIVE_KEY = 'vitalsync_active_workout';
export function loadActive() {
  try {
    const key = userStorageKey(ACTIVE_KEY);
    return key ? JSON.parse(localStorage.getItem(key)) : null;
  } catch {
    return null;
  }
}
export const saveActive = (s) => {
  const key = userStorageKey(ACTIVE_KEY);
  if (!key) throw new Error('Not signed in.');
  localStorage.setItem(key, JSON.stringify(s));
};
export const clearActive = () => {
  const key = userStorageKey(ACTIVE_KEY);
  if (key) localStorage.removeItem(key);
};

let uid = 0;
export const localId = (p = 'x') => `${p}_${Date.now()}_${uid++}`;

// Build the in-progress session from a routine day (or empty for Quick Start).
export function buildActiveSession({ routine, day, unit, previous = {} }) {
  const exercises = (day?.exercises || []).map((ex) => {
    const prev = previous[ex.name];
    return {
      id: localId('ex'),
      name: ex.name,
      muscles: ex.muscles || [],
      targetRpe: ex.rpe ?? null,
      note: '',
      noteOpen: false,
      unit: null, // per-exercise override; null = follow global
      sets: Array.from({ length: ex.sets || 3 }, (_, i) => ({
        id: localId('set'),
        type: i === 0 && ex.warmup ? 'warmup' : 'normal',
        targetKg: ex.targetKg ?? prev?.weightKg ?? null,
        targetReps: ex.targetReps ?? prev?.reps ?? Number(String(ex.reps || '10').split('-')[0]),
        prev: prev?.sets[i] || prev?.sets[prev.sets.length - 1] || null,
        weightKg: null,
        reps: null,
        done: false,
      })),
    };
  });
  return {
    id: localId('active'),
    routineId: routine?.id || null,
    routineName: routine?.name || null,
    dayId: day?.id || null,
    name: day?.name || 'Quick Workout',
    muscles: day?.muscles || [],
    startedAt: Date.now(),
    unit,
    exercises,
  };
}
