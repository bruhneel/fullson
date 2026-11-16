import { z } from 'zod';
import { ACTIVITY_TYPES } from '../models/User.js';
import { DATE_RE } from '../utils/logResource.js';

// The client mirrors filters into the URL and sends '' for unset ones.
const blank = (schema) => z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const MAX_RANGE_DAYS = 366;

export const summaryQuery = z.object({
  preset: blank(z.enum(['7D', '30D', '90D', 'custom'])).default('30D'),
  from: blank(z.string().regex(DATE_RE, 'Use YYYY-MM-DD')),
  to: blank(z.string().regex(DATE_RE, 'Use YYYY-MM-DD')),
  category: blank(z.enum(['all', 'workout', 'meal', 'water', 'sleep', 'weight'])).default('all'),
  workoutType: blank(z.enum(ACTIVITY_TYPES)),
  goalStatus: blank(z.enum(['all', 'in_progress', 'completed', 'overdue'])).default('all'),
}).strip()
  // The summary builds one row per day in JS, so an unbounded range would block the event loop.
  // NaN from an impossible date (2026-13-45) fails the comparison and is rejected too.
  .refine((f) => !(f.from && f.to) || (f.from <= f.to && (Date.parse(f.to) - Date.parse(f.from)) / 86400000 < MAX_RANGE_DAYS), {
    path: ['to'],
    message: `Pick a range of up to ${MAX_RANGE_DAYS} days`,
  });
