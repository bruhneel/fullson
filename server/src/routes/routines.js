import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { routineSchema } from '../validators/routines.js';
import { list, getOne, create, update, remove, duplicate } from '../controllers/routinesController.js';

const router = Router();
router.use(protect);
router.get('/', asyncHandler(list));
router.post('/', validate({ body: routineSchema }), asyncHandler(create));
router.get('/:id', asyncHandler(getOne));
router.put('/:id', validate({ body: routineSchema }), asyncHandler(update));
router.delete('/:id', asyncHandler(remove));
router.post('/:id/duplicate', asyncHandler(duplicate));

export default router;
