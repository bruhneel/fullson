import client from './client.js';
import { listExercisesMock } from '../mocks/exercises.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// GET /api/exercises?search&muscle&equipment → [{ id, name, primaryMuscle, muscles, equipment, category }]
export function list(params = {}) {
  if (USE_MOCK) return listExercisesMock(params);
  return client.get('/exercises', { params }).then((r) => r.data);
}

export const exercisesApi = { list };
