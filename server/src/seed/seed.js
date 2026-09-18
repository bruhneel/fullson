import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { demoUsers } from './demoUsers.js';

// npm run seed — wipes the demo accounts (and, in later steps, their logs) and recreates them.
async function main() {
  await mongoose.connect(env.mongoUri);
  const emails = demoUsers.map((u) => u.email);
  const { deletedCount } = await User.deleteMany({ email: { $in: emails } });
  console.log(`Removed ${deletedCount} existing demo user(s)`);

  for (const data of demoUsers) {
    const user = await User.create(data);
    console.log(`Created ${user.email} (${user.id})`);
  }
  await mongoose.disconnect();
  console.log('Seed complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
