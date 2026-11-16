import { z } from 'zod';
import { GENDER_VALUES, GOAL_VALUES } from '../utils/options.js';

// Password policy shared by register (and reused by profile password change later):
// min 8 chars, ≥1 uppercase, ≥1 number, ≥1 special character.
export const passwordSchema = z
  .string()
  .min(8, 'At least 8 characters')
  .regex(/[A-Z]/, 'One uppercase letter')
  .regex(/[0-9]/, 'One number')
  .regex(/[^A-Za-z0-9]/, 'One special character');

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
});

// Empty strings are treated as "missing" so blank number fields show a required (not range) error.
export const registerSchema = z
  .object({
    name: z.string().min(2, 'Enter your full name'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    age: z.preprocess(
      (v) => (v === '' || v == null ? undefined : v),
      z.coerce.number({ invalid_type_error: 'Age is required' }).int('Whole number').min(10, 'Min 10').max(100, 'Max 100'),
    ),
    gender: z.enum(GENDER_VALUES, { errorMap: () => ({ message: 'Select a gender' }) }),
    heightCm: z.preprocess(
      (v) => (v === '' || v == null ? undefined : v),
      z.coerce.number({ invalid_type_error: 'Height is required' }).min(100, 'Min 100 cm').max(250, 'Max 250 cm'),
    ),
    weightKg: z.preprocess(
      (v) => (v === '' || v == null ? undefined : v),
      z.coerce.number({ invalid_type_error: 'Weight is required' }).min(30, 'Min 30 kg').max(300, 'Max 300 kg'),
    ),
    goal: z.enum(GOAL_VALUES, { errorMap: () => ({ message: 'Select a goal' }) }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

// ── Profile (settings) ─────────────────────────────────────────────────────
const intField = (msg, min, max) =>
  z.preprocess(
    (v) => (v === '' || v == null ? undefined : v),
    z.coerce.number({ invalid_type_error: msg }).int('Whole number').min(min, `Min ${min}`).max(max, `Max ${max}`),
  );
const floatField = (msg, min, max) =>
  z.preprocess(
    (v) => (v === '' || v == null ? undefined : v),
    z.coerce.number({ invalid_type_error: msg }).min(min, `Min ${min}`).max(max, `Max ${max}`),
  );

// Same field rules as register, without the password fields.
export const profileSchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  age: intField('Age is required', 10, 100),
  gender: z.enum(GENDER_VALUES, { errorMap: () => ({ message: 'Select a gender' }) }),
  heightCm: floatField('Height is required', 100, 250),
  weightKg: floatField('Weight is required', 30, 300),
  goal: z.enum(GOAL_VALUES, { errorMap: () => ({ message: 'Select a goal' }) }),
  currentPassword: z.string().optional(), // asked for only when the email is being changed
});

export const targetsSchema = z.object({
  waterMl: intField('Water target is required', 500, 8000),
  calories: intField('Calorie target is required', 800, 8000),
  sleepHours: floatField('Sleep target is required', 3, 14),
  targetWeightKg: floatField('Target weight is required', 30, 300),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

// Scores a password 0–4 for the strength meter (independent of zod validity).
export function passwordScore(pw = '') {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

// ── Password reset ─────────────────────────────────────────────────────────
export const forgotSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

export const resetSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string().min(1, 'Confirm your password') })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });
