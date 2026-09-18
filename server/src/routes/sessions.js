import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sessionSchema, listSessionsQuery, lastPerformanceQuery } from '../validators/sessions.js';
import { list, lastPerformance, getOne, create, update, remove } from '../controllers/sessionsController.js';

const router = Router();
router.use(protect);
router.get('/', validate({ query: listSessionsQuery }), asyncHandler(list));
router.get('/last', validate({ query: lastPerformanceQuery }), asyncHandler(lastPerformance));
router.post('/', validate({ body: sessionSchema }), asyncHandler(create));
router.get('/:id', asyncHandler(getOne));
router.put('/:id', validate({ body: sessionSchema }), asyncHandler(update));
router.delete('/:id', asyncHandler(remove));

export default router;
