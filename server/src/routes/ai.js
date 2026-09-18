import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { chatSchema } from '../validators/ai.js';
import { chat, insights } from '../controllers/aiController.js';

// Per-user (not per-IP) limit: 30 coach messages per 15 minutes.
const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => req.user.id,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'You’ve sent a lot of messages — give the coach a few minutes.' },
});

const router = Router();
router.use(protect);
router.get('/insights', asyncHandler(insights));
router.post('/chat', chatLimiter, validate({ body: chatSchema }), asyncHandler(chat));

export default router;
