import { makeResourceApi } from './resource.js';

// /api/sleep — { date, bedtime, wakeTime, durationH, quality }
export const sleepApi = makeResourceApi('sleep', 'sleep');
