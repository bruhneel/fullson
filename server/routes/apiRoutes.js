import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { createResourceHandlers } from '../controllers/resourceController.js';
import { getDashboard, getAnalytics, handleAiChat } from '../controllers/dashboardController.js';

const router = Router();

// Protected tracker resources
const resources = ['workouts', 'meals', 'water', 'sleep', 'weight', 'goals'];

resources.forEach((name) => {
  const handlers = createResourceHandlers(name);
  router.get(`/${name}`, authenticate, handlers.getAll);
  router.get(`/${name}/:id`, authenticate, handlers.getOne);
  router.post(`/${name}`, authenticate, handlers.create);
  router.put(`/${name}/:id`, authenticate, handlers.update);
  router.delete(`/${name}/:id`, authenticate, handlers.remove);
});

router.get('/dashboard', authenticate, getDashboard);
router.get('/analytics/summary', authenticate, getAnalytics);
router.post('/ai/chat', authenticate, handleAiChat);

export default router;
