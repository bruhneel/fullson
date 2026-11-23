import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, required: true },
  action: { type: String, required: true },
  target: mongoose.Schema.Types.ObjectId,
  metadata: mongoose.Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false } });
auditSchema.index({ createdAt: -1, _id: -1 });

const sessionSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, required: true },
  tokenHash: { type: String, unique: true, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  tokenVersion: { type: Number, required: true },
});

const coverageSchema = new mongoose.Schema({ _id: String, startedAt: Date });

export const Audit = mongoose.model('AdminAudit', auditSchema);
export const AdminSession = mongoose.model('AdminSession', sessionSchema);
export const Coverage = mongoose.model('AnalyticsCoverage', coverageSchema);
