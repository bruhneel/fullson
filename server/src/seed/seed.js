import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Exercise } from '../models/Exercise.js';
import { exercises } from './exercises.js';
import { provisionDemos } from './demoProvision.js';

try {
  await mongoose.connect(env.mongoUri);
  const library = await Exercise.bulkWrite(
    exercises.map((exercise) => ({
      updateOne: { filter: { name: exercise.name }, update: { $set: exercise }, upsert: true },
    })),
  );
  console.log(`Exercise library: ${library.upsertedCount} added, ${exercises.length} total.`);
  if (!process.argv.includes('--library')) {
    await provisionDemos();
    console.log('Aarav and Diya demo accounts are ready.');
  }
} catch (error) {
  console.error('Seed setup failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
