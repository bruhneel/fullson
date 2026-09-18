import { Router } from 'express';
import { dbState } from '../config/db.js';

const router = Router();
// GET /api/health → { status, db }
router.get('/', (req, res) => {
  const db = dbState();
  res.status(db === 'connected' ? 200 : 503).json({ status: db === 'connected' ? 'ok' : 'degraded', db });
});

export default router;
