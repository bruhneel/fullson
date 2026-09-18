import { z } from 'zod';
import { GOAL_TYPES } from '../models/Goal.js';
import { DATE_RE, todayISO } from '../utils/logResource.js';

// Mirrors client/src/schemas/logSchemas.js goalSchema / goalCreateSchema.
const numOptional = z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  z.coerce.number().min(0, 'Min 0').optional(),
);

export const goalSchema = z.object({
  type: z.enum(GOAL_TYPES, { errorMap: () => ({ message: 'Select a type' }) }),
  title: z.string().trim().min(2, 'Title is required').max(80),
  targetValue: z.coerce.number({ invalid_type_error: 'Target is required' }).min(0.1, 'Min 0.1').max(1000000, 'Max 1000000'),
  unit: z.string().trim().min(1, 'Unit is required').max(20),
  current: numOptional, // manual current value (custom goals)
  deadline: z.string().regex(DATE_RE, 'Use YYYY-MM-DD'),
}).strip();

// Create requires a future deadline; editing an existing (possibly overdue) goal does not.
export const goalCreateSchema = goalSchema.refine((d) => d.deadline > todayISO(), {
  path: ['deadline'],
  message: 'Deadline must be in the future',
});
