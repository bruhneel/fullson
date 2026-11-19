import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, adminOnly } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { adminChatSchema } from '../validators/ai.js';
import { overview, userDetail, ask } from '../controllers/adminController.js';

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => req.user.id,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many questions — give the assistant a few minutes.' },
});

const router = Router();
router.use(protect, adminOnly);
router.get('/overview', asyncHandler(overview));
router.get('/users/:id', asyncHandler(userDetail));
router.post('/ai', aiLimiter, validate({ body: adminChatSchema }), asyncHandler(ask));

export default router;
