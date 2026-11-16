import { Routine } from '../models/Routine.js';
import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { Goal } from '../models/Goal.js';
import { computePrs } from '../services/prService.js';
import { demoUsers } from './demoUsers.js';
import { buildRoutines, buildDemoData } from './demoData.js';

const LOGS = [Routine, Session, Meal, Water, Sleep, Weight, Goal];
// The once-a-day rebuild is keyed on the server's (UTC) date, never the caller's X-Time-Zone:
// otherwise alternating time zones would make every demo login wipe and regenerate the data.
const serverDay = () => new Date().toISOString().slice(0, 10);
export const DEMO_EMAILS = demoUsers.map((u) => u.email);

// Wipes a demo user's logs and regenerates ~8 weeks of them ending today. Returns counts for logging.
export async function rebuildDemoLogs(user) {
  await Promise.all(LOGS.map((M) => M.deleteMany({ userId: user._id })));
  await user.constructor.updateOne({ _id: user._id }, { demoSeededOn: serverDay() });
  const routines = await Routine.create(buildRoutines(user.gender === 'female' ? 0.6 : 1).map((r) => ({ ...r, userId: user._id })));
  const { sessions, meals, water, sleep, weight, goals } = buildDemoData(user, routines);

  // Sessions go in date order one at a time so PRs are computed against genuinely earlier ones.
  let prCount = 0;
  for (const s of sessions) {
    const doc = new Session(s);
    if (doc.exercises) { doc.prs = await computePrs(doc); prCount += doc.prs.length; }
    await doc.save();
  }
  await Promise.all([Meal.insertMany(meals), Water.insertMany(water), Sleep.insertMany(sleep), Weight.insertMany(weight), Goal.insertMany(goals)]);
  return { routines: routines.length, sessions: sessions.length, strength: sessions.filter((s) => s.exercises).length, prCount, meals: meals.length, water: water.length, sleep: sleep.length, weight: weight.length, goals: goals.length };
}

// Demo data is generated relative to the day it was seeded, so it drifts out of date. Rebuild it on
// the first demo login of each day, so "Try the demo" always shows a lived-in dashboard.
// (Anything visitors logged on the shared demo account is reset at the same time.)
export async function freshenDemo(user) {
  if (!DEMO_EMAILS.includes(user.email)) return;
  // Claim today's rebuild atomically so simultaneous demo logins don't both regenerate.
  const claimed = await user.constructor.updateOne({ _id: user._id, demoSeededOn: { $ne: serverDay() } }, { demoSeededOn: serverDay() });
  if (claimed.modifiedCount) await rebuildDemoLogs(user);
}
