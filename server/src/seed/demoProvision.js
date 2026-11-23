import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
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

// One transaction per account keeps the marker, account, and sample data consistent.
// Existing records and account IDs are preserved, including when the setup is retried.
export async function provisionDemos() {
  await User.init();
  for (const fixture of demoUsers) {
    await mongoose.connection.transaction(async (transaction) => {
      const existing = await User.findOne({ email: fixture.email }).select('+demoSeededOn +password +tokenVersion').session(transaction);
      if (existing) {
        if (existing.role !== 'USER' || !existing.demoSeededOn) {
          throw new Error('A demo address belongs to an account without a trusted demo seed marker. Resolve the account conflict before provisioning.');
        }
        if (!await bcrypt.compare(fixture.password, existing.password)) {
          existing.password = fixture.password;
          existing.$inc('tokenVersion', 1);
          await existing.save({ session: transaction });
        }
        return;
      }

      const user = new User({ ...fixture, demoSeededOn: new Date().toISOString().slice(0, 10) });
      await user.save({ session: transaction });
      const plans = buildRoutines(user.gender === 'female' ? 0.6 : 1);
      const routines = await Routine.insertMany(plans.map((plan) => ({ ...plan, userId: user._id })), { session: transaction });
      const { sessions, meals, water, sleep, weight, goals } = buildDemoData(user, routines);
      // Later sessions compare against earlier working sets in the same transaction.
      for (const record of sessions) {
        const workout = new Session(record);
        if (workout.exercises) workout.prs = await computePrs(workout, transaction);
        await workout.save({ session: transaction });
      }
      for (const [Model, records] of [[Meal, meals], [Water, water], [Sleep, sleep], [Weight, weight], [Goal, goals]]) {
        if (records.length) await Model.insertMany(records, { session: transaction });
      }
    });
  }
}
