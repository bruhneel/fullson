import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { updateProfileSchema, updatePasswordSchema, deleteAccountSchema } from '../validators/users.js';
import { updateMe, updatePassword, deleteMe, exportMe } from '../controllers/usersController.js';

const router = Router();
router.use(protect);
router.put('/me', validate({ body: updateProfileSchema }), asyncHandler(updateMe));
router.put('/me/password', validate({ body: updatePasswordSchema }), asyncHandler(updatePassword));
router.get('/me/export', asyncHandler(exportMe));
router.delete('/me', validate({ body: deleteAccountSchema }), asyncHandler(deleteMe));

export default router;
