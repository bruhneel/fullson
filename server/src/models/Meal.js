import { makeLogModel } from '../utils/logResource.js';

export const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

// /api/meals — { date, type, name, calories, proteinG, carbsG, fatG }
export const Meal = makeLogModel('Meal', {
  type: { type: String, enum: MEAL_TYPES, required: true },
  name: { type: String, required: true, trim: true },
  calories: { type: Number, required: true, min: 0, max: 10000 },
  proteinG: { type: Number, required: true, min: 0, max: 1000 },
  carbsG: { type: Number, required: true, min: 0, max: 1000 },
  fatG: { type: Number, required: true, min: 0, max: 1000 },
});
