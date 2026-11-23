import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Mirrors client/src/utils/options.js + mocks/users.js.
export const GENDERS = ['male', 'female', 'other'];
export const GOALS = ['lose_weight', 'build_muscle', 'improve_endurance', 'maintain', 'general_fitness'];
export const UNITS = ['kg', 'lbs'];
export const ACTIVITY_TYPES = ['Strength', 'Cardio', 'Cycling', 'Running', 'Swimming', 'Yoga', 'HIIT', 'Sports', 'Other'];
export const DEFAULT_TARGETS = { waterMl: 2500, calories: 2150, sleepHours: 8 };

const requiresMemberProfile = function () { return this.role !== 'ADMIN'; };

const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['ADMIN', 'USER'], default: 'USER' },
    status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
    lastActiveAt: Date,
    lastLoginAt: Date,
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true, select: false },
    // Password reset: sha256 of the emailed token + expiry. Never returned by default.
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    // Demo accounts only: the day their sample logs were last generated (see seed/demoReset.js).
    demoSeededOn: { type: String, select: false },
    // Bumped on password change/reset; tokens signed with an older value stop working.
    tokenVersion: { type: Number, default: 0, select: false },
    gender: { type: String, enum: GENDERS, required: requiresMemberProfile },
    age: { type: Number, required: requiresMemberProfile, min: 10, max: 100 },
    heightCm: { type: Number, required: requiresMemberProfile, min: 100, max: 250 },
    weightKg: { type: Number, required: requiresMemberProfile, min: 30, max: 300 },
    goal: { type: String, enum: GOALS, required: requiresMemberProfile },
    dailyTargets: {
      waterMl: { type: Number, default: DEFAULT_TARGETS.waterMl },
      calories: { type: Number, default: DEFAULT_TARGETS.calories },
      sleepHours: { type: Number, default: DEFAULT_TARGETS.sleepHours },
    },
    targetWeightKg: { type: Number, min: 30, max: 300 },
    unitPreference: { type: String, enum: UNITS, default: 'kg' },
    favoriteActivityTypes: { type: [{ type: String, enum: ACTIVITY_TYPES }], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      // Client contract: `user = { id, name, email, gender, age, heightCm, weightKg, goal,
      // dailyTargets, targetWeightKg, unitPreference, favoriteActivityTypes }`
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.password;
        // Internal auth/demo bookkeeping never leaves the server, even when selected for a check.
        delete ret.tokenVersion;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpires;
        delete ret.demoSeededOn;
        delete ret.role;
        delete ret.status;
        delete ret.lastActiveAt;
        delete ret.lastLoginAt;
        delete ret.createdAt;
        delete ret.updatedAt;
        return ret;
      },
    },
  },
);

userSchema.index({ createdAt: 1, _id: 1 });
userSchema.index({ lastActiveAt: -1, _id: -1 });
userSchema.index({ lastLoginAt: -1 });
userSchema.index({ name: 1, _id: 1 });
userSchema.index({ status: 1, createdAt: 1, _id: 1 });

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model('User', userSchema);
