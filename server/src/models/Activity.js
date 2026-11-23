import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  hour: { type: Date, required: true },
  feature: { type: String, required: true },
});
schema.index({ userId: 1, hour: 1, feature: 1 }, { unique: true });
schema.index({ hour: 1, feature: 1 });

export const Activity = mongoose.model('Activity', schema);
