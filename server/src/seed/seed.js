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
import { demoUsers } from './demoUsers.js';
import { exercises } from './exercises.js';
import { rebuildDemoLogs } from './demoReset.js';

const LOGS = [Routine, Session, Meal, Water, Sleep, Weight, Goal];

// npm run seed — upserts the global exercise library (ids stay stable), wipes the demo accounts and
// everything they own, then recreates ~8 weeks of logs for each.
// npm run seed -- --library — only upserts the exercise library (leaves users/logs untouched).
// npm run seed -- --admin <email> — only promotes that existing account to admin.
async function main() {
  await mongoose.connect(env.mongoUri);

  const adminAt = process.argv.indexOf('--admin');
  if (adminAt !== -1) {
    const email = String(process.argv[adminAt + 1] || '').toLowerCase();
    const r = await User.updateOne({ email }, { role: 'admin' });
    await mongoose.disconnect();
    if (!r.matchedCount) throw new Error(`No account with email "${email}" — register it first.`);
    console.log(`${email} is now an admin.`);
    return;
  }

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
    const n = await rebuildDemoLogs(user);
    console.log(`${user.email}: ${n.routines} routines, ${n.sessions} sessions (${n.strength} strength, ${n.prCount} PRs), ${n.meals} meals, ${n.water} water, ${n.sleep} sleep, ${n.weight} weight, ${n.goals} goals`);
  }
  await mongoose.disconnect();
  console.log('Seed complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
