import { makeLogModel } from '../utils/logResource.js';

// /api/weight — { date, weightKg }
export const Weight = makeLogModel('Weight', {
  weightKg: { type: Number, required: true, min: 30, max: 300 },
});
