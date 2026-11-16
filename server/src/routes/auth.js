import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/auth.js';
import { register, login, me, forgotPassword, resetPassword } from '../controllers/authController.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Try again in 15 minutes.' },
});

// Per-account guard on top of the per-IP one: 10 failed logins per email per 15 minutes, so a
// password can't be guessed from many IPs. Runs after validation (req.body.email is a string).
// ponytail: in-memory counters, per process. Use a shared store (rate-limit-redis) if the API
// ever runs as more than one instance.
const accountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.body.email.toLowerCase(),
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many failed attempts for this account. Try again in 15 minutes.' },
});

const router = Router();
router.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(register));
router.post('/login', authLimiter, validate({ body: loginSchema }), accountLimiter, asyncHandler(login));
router.post('/forgot-password', authLimiter, validate({ body: forgotPasswordSchema }), asyncHandler(forgotPassword));
router.post('/reset-password', authLimiter, validate({ body: resetPasswordSchema }), asyncHandler(resetPassword));
router.get('/me', protect, asyncHandler(me));

export default router;
