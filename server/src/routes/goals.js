import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { goalSchema, goalCreateSchema } from '../validators/goals.js';
import { list, create, update, remove } from '../controllers/goalsController.js';

const router = Router();
router.use(protect);
router.get('/', asyncHandler(list));
router.post('/', validate({ body: goalCreateSchema }), asyncHandler(create));
router.put('/:id', validate({ body: goalSchema }), asyncHandler(update));
router.delete('/:id', asyncHandler(remove));

export default router;
