import mongoose from 'mongoose';
import { toJSON, subdoc } from '../utils/toJSON.js';
import { ACTIVITY_TYPES } from './User.js';
import { sessionTotals } from '../utils/strength.js';

export const INTENSITIES = ['Low', 'Medium', 'High'];
export const SET_TYPES = ['normal', 'warmup', 'drop'];

const setSchema = new mongoose.Schema(
  {
    type: { type: String, enum: SET_TYPES, default: 'normal' },
    weightKg: { type: Number, min: 0, max: 500 },
    reps: { type: Number, min: 1, max: 100 },
    done: { type: Boolean, default: true },
  },
  subdoc,
);

const exerciseEntrySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    muscles: { type: [String], default: [] },
    note: { type: String, maxlength: 280 },
    sets: { type: [setSchema], default: [] },
  },
  subdoc,
);

// /api/workouts — a logged session. `date` is a YYYY-MM-DD string exactly as the client sends it.
const sessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    name: { type: String, required: true, trim: true },
    durationMin: { type: Number, required: true, min: 1, max: 600 },
    intensity: { type: String, enum: INTENSITIES, required: true },
    calories: { type: Number, required: true, min: 0, max: 5000 },
    notes: { type: String, maxlength: 280 },
    startTime: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    rpe: { type: Number, min: 1, max: 10 },
    distanceM: { type: Number, min: 0, max: 100000 },
    laps: { type: Number, min: 0, max: 500 },
    exercises: { type: [exerciseEntrySchema], default: undefined },
    volumeKg: { type: Number },
    totalSets: { type: Number },
    totalReps: { type: Number },
    routineId: { type: String },
    dayId: { type: String },
    // Personal records set in this session (computed on save, never client-supplied).
    prs: {
      type: [new mongoose.Schema({ exercise: String, weightKg: Number, reps: Number, e1rm: Number, prevE1rm: Number }, subdoc)],
      default: undefined,
    },
  },
  { timestamps: true, toJSON },
);

sessionSchema.index({ userId: 1, date: -1 });
sessionSchema.index({ userId: 1, 'exercises.name': 1 });

// Server owns the totals: recompute from working sets on every save.
sessionSchema.pre('validate', function computeTotals() {
  if (Array.isArray(this.exercises)) Object.assign(this, sessionTotals(this.exercises));
});

export const Session = mongoose.model('Session', sessionSchema);
