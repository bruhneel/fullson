import { makeResourceApi } from './resource.js';

// /api/workouts — { date, type, name, durationMin, intensity, calories, notes?, startTime?, rpe?,
// distanceM?, laps?, exercises?, volumeKg?, routineId? }
export const sessionsApi = makeResourceApi('workouts', 'workouts');
