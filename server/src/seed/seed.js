import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Exercise } from '../models/Exercise.js';
import { Routine } from '../models/Routine.js';
import { Session } from '../models/Session.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { Goal } from '../models/Goal.js';
import { computePrs } from '../services/prService.js';
import { demoUsers } from './demoUsers.js';
import { exercises } from './exercises.js';
import { buildRoutines, buildDemoData } from './demoData.js';

const LOGS = [Routine, Session, Meal, Water, Sleep, Weight, Goal];

// npm run seed — upserts the global exercise library (ids stay stable), wipes the demo accounts and
// everything they own, then recreates ~8 weeks of logs for each.
// npm run seed -- --library — only upserts the exercise library (leaves users/logs untouched).
async function main() {
  await mongoose.connect(env.mongoUri);

  const lib = await Exercise.bulkWrite(
    exercises.map((ex) => ({ updateOne: { filter: { name: ex.name }, update: { $set: ex }, upsert: true } })),
  );
  console.log(`Exercise library: ${lib.upsertedCount} added, ${lib.modifiedCount} updated, ${exercises.length} total`);
  if (process.argv.includes('--library')) {
    await mongoose.disconnect();
    console.log('Library-only seed complete.');
    return;
  }

  const emails = demoUsers.map((u) => u.email);
  const old = await User.find({ email: { $in: emails } }).select('_id');
  const ids = old.map((u) => u._id);
  if (ids.length) {
    const wiped = await Promise.all(LOGS.map((M) => M.deleteMany({ userId: { $in: ids } })));
    console.log(`Wiped ${wiped.reduce((a, r) => a + r.deletedCount, 0)} records of ${ids.length} demo user(s)`);
    await User.deleteMany({ _id: { $in: ids } });
  }

  for (const data of demoUsers) {
    const user = await User.create(data);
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
    console.log(`${user.email}: ${routines.length} routines, ${sessions.length} sessions (${sessions.filter((s) => s.exercises).length} strength, ${prCount} PRs), ${meals.length} meals, ${water.length} water, ${sleep.length} sleep, ${weight.length} weight, ${goals.length} goals`);
  }
  await mongoose.disconnect();
  console.log('Seed complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
