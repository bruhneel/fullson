import { makeResourceApi } from './resource.js';

// /api/workouts — { date, type, name, durationMin, calories }
export const workoutApi = makeResourceApi('workouts', 'workouts');
