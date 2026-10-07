import { z } from 'zod';
import { GENDERS, GOALS } from '../models/User.js';

// Mirrors client/src/schemas/authSchemas.js exactly.
export const passwordSchema = z
  .string()
  .min(8, 'At least 8 characters')
  .regex(/[A-Z]/, 'One uppercase letter')
  .regex(/[0-9]/, 'One number')
  .regex(/[^A-Za-z0-9]/, 'One special character');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: passwordSchema,
  confirmPassword: z.string().optional(),
  age: z.coerce.number({ invalid_type_error: 'Age is required' }).int('Whole number').min(10, 'Min 10').max(100, 'Max 100'),
  gender: z.enum(GENDERS, { errorMap: () => ({ message: 'Select a gender' }) }),
  heightCm: z.coerce.number({ invalid_type_error: 'Height is required' }).min(100, 'Min 100 cm').max(250, 'Max 250 cm'),
  weightKg: z.coerce.number({ invalid_type_error: 'Weight is required' }).min(30, 'Min 30 kg').max(300, 'Max 300 kg'),
  goal: z.enum(GOALS, { errorMap: () => ({ message: 'Select a goal' }) }),
}).refine((d) => d.confirmPassword == null || d.password === d.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match',
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid or expired reset link.'),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
});
