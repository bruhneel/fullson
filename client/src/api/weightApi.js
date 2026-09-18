import { makeResourceApi } from './resource.js';

// /api/weight — { date, weightKg }
export const weightApi = makeResourceApi('weight', 'weight');
