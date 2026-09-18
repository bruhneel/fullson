import { z } from 'zod';
import { ACTIVITY_TYPES } from '../models/User.js';
import { INTENSITIES, SET_TYPES } from '../models/Session.js';

const todayISO = () => new Date().toISOString().slice(0, 10);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const dateStr = z.string().regex(DATE_RE, 'Use YYYY-MM-DD');
const dateNotFuture = dateStr.refine((v) => v <= todayISO(), 'Date cannot be in the future');
const optNum = (min, max, int = false) => z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  (int ? z.coerce.number().int('Whole number') : z.coerce.number()).min(min, `Min ${min}`).max(max, `Max ${max}`).optional(),
);

// Mirrors client/src/schemas/logSchemas.js setSchema. Unticked sets may be empty; ticked sets
// must carry weight + reps.
const setSchema = z.object({
  type: z.enum(SET_TYPES).default('normal'),
  weightKg: optNum(0, 500),
  reps: optNum(1, 100, true),
  done: z.boolean().default(true),
}).strip().refine((s) => !s.done || (s.weightKg != null && s.reps != null), {
  message: 'Completed sets need weightKg (0–500) and reps (1–100)',
});

const exerciseEntry = z.object({
  name: z.string().trim().min(1, 'Exercise name is required'),
  muscles: z.array(z.string().trim().min(1)).default([]),
  note: z.string().max(280, 'Keep notes under 280 characters').optional(),
  sets: z.array(setSchema).default([]),
}).strip();

// Mirrors cardioSessionSchema + the strength payload ActiveWorkout sends. volumeKg/totalSets
// from the client are dropped — the server recomputes them.
export const sessionSchema = z.object({
  date: dateNotFuture,
  type: z.enum(ACTIVITY_TYPES, { errorMap: () => ({ message: 'Select a type' }) }),
  name: z.string().trim().min(1, 'Name is required').max(80),
  durationMin: z.coerce.number().int('Whole number').min(1, 'Min 1').max(600, 'Max 600'),
  intensity: z.enum(INTENSITIES, { errorMap: () => ({ message: 'Pick an intensity' }) }),
  calories: z.coerce.number().min(0, 'Min 0').max(5000, 'Max 5000'),
  notes: z.string().max(280, 'Keep notes under 280 characters').optional(),
  startTime: z.string().regex(TIME_RE, 'Use HH:MM (24h)').optional(),
  rpe: optNum(1, 10, true),
  distanceM: optNum(0, 100000),
  laps: optNum(0, 500, true),
  exercises: z.array(exerciseEntry).optional(),
  routineId: z.string().max(40).optional(),
  dayId: z.string().max(40).optional(),
}).strip();

export const listSessionsQuery = z.object({
  from: dateStr.optional(),
  to: dateStr.optional(),
  type: z.enum(ACTIVITY_TYPES).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strip();

export const lastPerformanceQuery = z.object({
  exercise: z.string().trim().min(1, 'exercise is required'),
}).strip();
