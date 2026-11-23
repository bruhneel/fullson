import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { Coverage } from './admin/models.js';
import { app } from './app.js';

try {
  await connectDb();
  await Coverage.updateOne({ _id: 'platform' }, { $setOnInsert: { startedAt: new Date() } }, { upsert: true });
} catch (err) {
  console.error(`MongoDB connection failed: ${err.message}`);
  process.exit(1);
}

app.listen(env.port, () => console.log(`VitalSync API listening on http://localhost:${env.port} (${env.nodeEnv})`));
