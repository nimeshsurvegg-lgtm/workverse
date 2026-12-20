import { Router } from 'express';
import {
  register,
  login,
  me,
  uploadImage,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
  updatePreferences,
  deleteMyAccount,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  registerSchema,
  loginSchema,
  requestResetSchema,
  resetPasswordSchema,
  preferencesSchema,
} from '../validators/schemas';
import { upload } from '../utils/upload';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', authenticate, me);
router.post('/upload', authenticate, upload.single('image'), uploadImage);
router.post('/request-password-reset', validate(requestResetSchema), requestPasswordReset);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/verify-email', authenticate, verifyEmail);
router.patch('/preferences', authenticate, validate(preferencesSchema), updatePreferences);
router.delete('/account', authenticate, deleteMyAccount);

export default router;
