import { Activity } from '../models/Activity.js';
import { User } from '../models/User.js';

const features = {
  dashboard: 'Dashboard', workouts: 'Workouts', routines: 'Routines',
  meals: 'Nutrition', water: 'Hydration', sleep: 'Sleep', weight: 'Body',
  goals: 'Goals', analytics: 'Personal analytics', ai: 'AI Coach', users: 'Profile',
};
export const measuredFeatures = Object.values(features);
const recent = new Map();
const lastSeen = new Map();

function remember(cache, key) {
  if (cache.size >= 10000) cache.clear();
  cache.set(key, true);
}

export function trackActivity(req, res, next) {
  const resource = req.originalUrl.split('/')[2]?.split('?')[0];
  const feature = features[resource];
  if (feature && !(resource === 'users' && req.method === 'DELETE')) res.once('finish', () => {
    if (res.statusCode < 300) recordActivity(req.user, feature);
  });
  next();
}

export function recordActivity(user, feature) {
  const now = new Date();
  const hour = new Date(Math.floor(+now / 3600000) * 3600000);
  const key = [user.id, +hour, feature].join(':');
  if (!recent.has(key)) {
    remember(recent, key);
    Activity.updateOne({ userId: user._id, hour, feature }, { $setOnInsert: { hour } }, { upsert: true }).catch((error) => {
      if (error.code === 11000) return; // another API process inserted the same bucket
      recent.delete(key);
      console.error('[activity] recording failed', error.name);
    });
  }
  const seenKey = user.id + ':' + Math.floor(+now / 300000);
  if (!lastSeen.has(seenKey)) {
    remember(lastSeen, seenKey);
    User.updateOne({ _id: user._id }, { $max: { lastActiveAt: now } }, { timestamps: false }).catch((error) => {
      lastSeen.delete(seenKey);
      console.error('[activity] last-seen update failed', error.name);
    });
  }
}
