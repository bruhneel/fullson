import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { updateProfileSchema, updatePasswordSchema } from '../validators/users.js';
import { updateMe, updatePassword } from '../controllers/usersController.js';

const router = Router();
router.use(protect);
router.put('/me', validate({ body: updateProfileSchema }), asyncHandler(updateMe));
router.put('/me/password', validate({ body: updatePasswordSchema }), asyncHandler(updatePassword));

export default router;
