import { makeLogModel } from '../utils/logResource.js';

// /api/water — { date, amountMl }
export const Water = makeLogModel('Water', {
  amountMl: { type: Number, required: true, min: 1, max: 5000 },
});
