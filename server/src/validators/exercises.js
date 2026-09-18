import { z } from 'zod';
import { EQUIPMENT } from '../models/Exercise.js';

export const listExercisesQuery = z.object({
  search: z.string().trim().max(60).optional(),
  muscle: z.string().trim().max(40).optional(),
  equipment: z.enum(EQUIPMENT).optional(),
}).strip();
