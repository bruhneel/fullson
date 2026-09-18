import { makeLogRouter } from '../utils/logResource.js';
import { Meal } from '../models/Meal.js';
import { Water } from '../models/Water.js';
import { Sleep } from '../models/Sleep.js';
import { Weight } from '../models/Weight.js';
import { mealSchema, waterSchema, sleepSchema, weightSchema } from '../validators/logs.js';

export const mealsRouter = makeLogRouter(Meal, 'Meal', mealSchema);
export const waterRouter = makeLogRouter(Water, 'Water entry', waterSchema);
export const sleepRouter = makeLogRouter(Sleep, 'Sleep entry', sleepSchema);
export const weightRouter = makeLogRouter(Weight, 'Weight entry', weightSchema);
