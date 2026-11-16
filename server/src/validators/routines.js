import { z } from 'zod';
import { ROUTINE_SOURCES } from '../models/Routine.js';
import { exerciseName, muscleList } from './sessions.js';

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id');

const routineExercise = z.object({
  exerciseId: objectId.optional(),
  name: exerciseName,
  muscles: muscleList,
  sets: z.coerce.number().int('Whole number').min(1, 'Min 1 set').max(20, 'Max 20 sets'),
  // Client sends "6-8" or 8; stored as a string either way.
  reps: z.union([z.number(), z.string()]).transform(String).pipe(z.string().trim().min(1, 'Reps are required').max(10)),
  targetKg: z.coerce.number().min(0, 'Min 0 kg').max(500, 'Max 500 kg').optional(),
  targetReps: z.coerce.number().int('Whole number').min(1, 'Min 1').max(100, 'Max 100').optional(),
  warmup: z.boolean().optional(),
  rpe: z.coerce.number().min(1, 'Min 1').max(10, 'Max 10').optional(),
  restSec: z.coerce.number().int('Whole number').min(0, 'Min 0').max(600, 'Max 600').optional(),
}).strip();

const routineDay = z.object({
  id: objectId.optional(),
  name: z.string().trim().min(1, 'Day name is required').max(80, 'Keep day names under 80 characters'),
  muscles: muscleList,
  exercises: z.array(routineExercise).min(1, 'Add at least one exercise').max(40, 'Max 40 exercises per day'),
}).strip();

export const routineSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  source: z.enum(ROUTINE_SOURCES).optional(),
  goal: z.string().trim().min(1, 'Goal is required').max(80),
  daysPerWeek: z.coerce.number().int('Whole number').min(1, 'Min 1').max(7, 'Max 7'),
  equipment: z.string().trim().min(1, 'Equipment is required').max(80),
  durationMin: z.coerce.number().int('Whole number').min(5, 'Min 5').max(300, 'Max 300').optional(),
  days: z.array(routineDay).min(1, 'Add at least one day').max(7),
}).strip();
