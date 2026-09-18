import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { app } from './app.js';

try {
  await connectDb();
} catch (err) {
  console.error(`MongoDB connection failed: ${err.message}`);
  process.exit(1);
}

app.listen(env.port, () => console.log(`VitalSync API listening on http://localhost:${env.port} (${env.nodeEnv})`));
