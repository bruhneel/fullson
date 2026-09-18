import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listExercisesQuery } from '../validators/exercises.js';
import { list, getOne, history } from '../controllers/exercisesController.js';

const router = Router();
router.use(protect);
router.get('/', validate({ query: listExercisesQuery }), asyncHandler(list));
router.get('/:id', asyncHandler(getOne));
router.get('/:id/history', asyncHandler(history));

export default router;
