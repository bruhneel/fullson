import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { summaryQuery } from '../validators/analytics.js';
import { getSummary } from '../controllers/analyticsController.js';

const router = Router();
router.get('/summary', protect, validate({ query: summaryQuery }), asyncHandler(getSummary));

export default router;
