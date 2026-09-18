import { z } from 'zod';
import { MEAL_TYPES } from '../models/Meal.js';
import { dateNotFuture, num, TIME_RE } from '../utils/logResource.js';

// Mirrors client/src/schemas/logSchemas.js (meal / water / sleep / weight).
const notes = z.string().max(280, 'Keep notes under 280 characters').optional();
const time = (label) => z.string().min(1, `${label} is required`).regex(TIME_RE, 'Use HH:MM (24h)');

export const mealSchema = z.object({
  date: dateNotFuture,
  type: z.enum(MEAL_TYPES, { errorMap: () => ({ message: 'Select a type' }) }),
  name: z.string().trim().min(1, 'Name is required').max(80),
  calories: num(0, 10000, { required: 'Calories is required' }),
  proteinG: num(0, 1000, { required: 'Protein is required' }),
  carbsG: num(0, 1000, { required: 'Carbs is required' }),
  fatG: num(0, 1000, { required: 'Fat is required' }),
}).strip();

export const waterSchema = z.object({
  date: dateNotFuture,
  amountMl: num(1, 5000, { required: 'Amount is required' }),
}).strip();

// Any client-sent durationH is stripped; the server derives it from bedtime/wakeTime.
export const sleepSchema = z.object({
  date: dateNotFuture,
  bedtime: time('Bedtime'),
  wakeTime: time('Wake time'),
  quality: num(1, 5, { int: true, required: 'Quality is required' }),
  notes,
}).strip();

export const weightSchema = z.object({
  date: dateNotFuture,
  weightKg: num(30, 300, { required: 'Weight is required' }),
}).strip();
