import { Router } from 'express';
import { getMe, updateProfile, updatePassword } from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/me', getMe);
router.put('/me', updateProfile);
router.put('/me/password', updatePassword);

export default router;
