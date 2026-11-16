import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';

// POST /api/client-errors → 204. Frontend crashes (error boundary, uncaught errors) are printed to
// the server log so they don't go unnoticed. ponytail: log only; swap for Sentry etc. if deployed.
const schema = z.object({
  message: z.string().max(500),
  stack: z.string().max(4000).optional(),
  url: z.string().max(500).optional(),
});

const router = Router();
router.post(
  '/',
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }),
  validate({ body: schema }),
  (req, res) => {
    const { message, stack, url } = req.body;
    // One JSON line per report: this endpoint is public, so raw text could forge extra log lines.
    console.error(`[client-error] ${JSON.stringify({ message, url, stack })}`);
    res.status(204).end();
  },
);

export default router;
