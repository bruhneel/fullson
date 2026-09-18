import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getDashboard } from '../controllers/dashboardController.js';

const router = Router();
router.get('/', protect, asyncHandler(getDashboard));

export default router;
