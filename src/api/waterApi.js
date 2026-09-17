import { makeResourceApi } from './resource.js';

// /api/water — { date, amountMl }
export const waterApi = makeResourceApi('water', 'water');
