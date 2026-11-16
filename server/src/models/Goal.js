import mongoose from 'mongoose';
import { DATE_RE } from '../utils/logResource.js';

export const GOAL_TYPES = ['weight', 'workout_minutes', 'workout_sessions', 'calories', 'water', 'sleep', 'custom'];

// /api/goals — { id, type, title, targetValue, unit, current?, deadline, createdAt } where both dates
// are YYYY-MM-DD strings (createdAt anchors "progress since"). Progress fields are computed on read.
const goalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: GOAL_TYPES, required: true },
    title: { type: String, required: true, trim: true },
    targetValue: { type: Number, required: true, min: 0.1, max: 1000000 },
    unit: { type: String, required: true, trim: true },
    current: { type: Number, min: 0 },
    // Weight goals: body weight when the goal was set (server-set). Progress is measured from
    // here, so editing the profile weight later doesn't move it. Older goals have none.
    startValue: { type: Number, min: 0 },
    deadline: { type: String, required: true, match: DATE_RE },
    createdAt: { type: String, required: true, match: DATE_RE },
  },
  {
    timestamps: false,
    toJSON: {
      versionKey: false,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.userId;
        return ret;
      },
    },
  },
);

goalSchema.index({ userId: 1, createdAt: -1 });

export const Goal = mongoose.model('Goal', goalSchema);
