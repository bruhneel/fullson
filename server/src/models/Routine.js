import mongoose from 'mongoose';
import { subdoc } from '../utils/toJSON.js';

export const ROUTINE_SOURCES = ['user', 'ai'];

const routineExerciseSchema = new mongoose.Schema(
  {
    exerciseId: { type: String }, // library id when the exercise came from the AI coach
    name: { type: String, required: true, trim: true },
    muscles: { type: [String], default: [] },
    sets: { type: Number, required: true, min: 1, max: 20 },
    reps: { type: String, required: true }, // "8" or a range like "6-8"
    targetKg: { type: Number, min: 0, max: 500 },
    targetReps: { type: Number, min: 1, max: 100 },
    warmup: { type: Boolean },
    rpe: { type: Number, min: 1, max: 10 },
    restSec: { type: Number, min: 0, max: 600 },
  },
  subdoc,
);

// Days keep their own id: sessions reference `dayId` and the client's "Start" buttons key on it.
const daySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    muscles: { type: [String], default: [] },
    exercises: { type: [routineExerciseSchema], default: [] },
  },
  {
    toJSON: {
      versionKey: false,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

// /api/routines — { id, name, source, goal, daysPerWeek, equipment, durationMin?, createdAt, days[] }
const routineSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    source: { type: String, enum: ROUTINE_SOURCES, default: 'user' },
    goal: { type: String, required: true, trim: true },
    daysPerWeek: { type: Number, required: true, min: 1, max: 7 },
    equipment: { type: String, required: true, trim: true },
    durationMin: { type: Number, min: 5, max: 300 },
    days: { type: [daySchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        // Client contract: createdAt is a YYYY-MM-DD string.
        ret.createdAt = ret.createdAt instanceof Date ? ret.createdAt.toISOString().slice(0, 10) : ret.createdAt;
        delete ret._id;
        delete ret.userId;
        delete ret.updatedAt;
        return ret;
      },
    },
  },
);

routineSchema.index({ userId: 1, createdAt: -1 });

export const Routine = mongoose.model('Routine', routineSchema);
