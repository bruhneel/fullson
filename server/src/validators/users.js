import { z } from 'zod';
import { GENDERS, GOALS, UNITS, ACTIVITY_TYPES } from '../models/User.js';
import { passwordSchema } from './auth.js';

// Mirrors client/src/schemas/authSchemas.js (profileSchema + targetsSchema). Every field is
// optional because PUT /users/me accepts any editable subset; unknown keys are rejected.
export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  age: z.coerce.number().int('Whole number').min(10, 'Min 10').max(100, 'Max 100'),
  gender: z.enum(GENDERS, { errorMap: () => ({ message: 'Select a gender' }) }),
  heightCm: z.coerce.number().min(100, 'Min 100').max(250, 'Max 250'),
  weightKg: z.coerce.number().min(30, 'Min 30').max(300, 'Max 300'),
  goal: z.enum(GOALS, { errorMap: () => ({ message: 'Select a goal' }) }),
  dailyTargets: z.object({
    waterMl: z.coerce.number().int('Whole number').min(500, 'Min 500').max(8000, 'Max 8000'),
    calories: z.coerce.number().int('Whole number').min(800, 'Min 800').max(8000, 'Max 8000'),
    sleepHours: z.coerce.number().min(3, 'Min 3').max(14, 'Max 14'),
  }).partial().strict(),
  targetWeightKg: z.coerce.number().min(30, 'Min 30').max(300, 'Max 300'),
  unitPreference: z.enum(UNITS, { errorMap: () => ({ message: 'Unit must be kg or lbs' }) }),
  favoriteActivityTypes: z.array(z.enum(ACTIVITY_TYPES)).max(ACTIVITY_TYPES.length),
  // Only read when the email changes: proves the caller knows the password, not just a token.
  currentPassword: z.string().max(200),
}).partial().strict();

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password to confirm'),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: passwordSchema,
}).strict();
