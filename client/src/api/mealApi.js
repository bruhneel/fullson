import { makeResourceApi } from './resource.js';

// /api/meals — { date, type, name, calories, proteinG, carbsG, fatG }
export const mealApi = makeResourceApi('meals', 'meals');
