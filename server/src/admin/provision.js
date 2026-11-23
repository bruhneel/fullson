import mongoose from 'mongoose';
import { z } from 'zod';
import { DEMO_EMAILS } from '../seed/demoUsers.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { passwordSchema } from '../validators/auth.js';

const email = z.string().trim().email().parse(process.env.ADMIN_EMAIL).toLowerCase();
if (DEMO_EMAILS.includes(email)) throw new Error('Choose an email outside the reserved demo accounts.');
const password = passwordSchema.min(16).refine((value) => Buffer.byteLength(value) <= 72).parse(process.env.ADMIN_PASSWORD);
await mongoose.connect(env.mongoUri);
try {
  await User.create({ name: 'Administrator', email, password, role: 'ADMIN' });
  console.log('Administrator account created.');
} catch (error) {
  console.error(error.code === 11000 ? 'That email already belongs to an account.' : 'Administrator provisioning failed.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
