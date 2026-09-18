import mongoose from 'mongoose';
import { toJSON } from '../utils/toJSON.js';

export const EQUIPMENT = ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Other'];
export const CATEGORIES = ['Push', 'Pull', 'Legs', 'Core', 'Full body'];

// Global exercise library (not user-scoped). Routines and sessions reference exercises by
// `name`, which is unique — the seed upserts by name so ids stay stable across reseeds.
const exerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, index: true },
    muscles: { type: [String], default: [] },
    primaryMuscle: { type: String, required: true },
    equipment: { type: String, enum: EQUIPMENT, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
  },
  { timestamps: true, toJSON },
);

exerciseSchema.index({ name: 'text' });

export const Exercise = mongoose.model('Exercise', exerciseSchema);
