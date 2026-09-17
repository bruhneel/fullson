import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('[DB] No MONGODB_URI provided. Using local persistent JSON datastore (server/data/db.json).');
    return null;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[DB] MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(`[DB] MongoDB connection failed: ${error.message}. Falling back to local persistent datastore.`);
    return null;
  }
}
