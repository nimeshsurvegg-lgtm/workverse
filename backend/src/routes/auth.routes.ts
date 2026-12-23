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
import {
  logout,
  logoutAll,
  listSessions,
  revokeSession,
  getVerificationStatus,
  requestOtp,
  confirmOtp,
  getOnboarding,
  saveOnboardingStep,
  submitOnboarding,
  getAccountContext,
  switchAccountContext,
  getPrivacySettings,
  updatePrivacySettings,
  changePassword,
  startMfaSetup,
  confirmMfaSetup,
  disableMfa,
  getSecurityEvents,
  requestDeletion,
  cancelDeletionRequest,
} from '../controllers/authModule2.controller';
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

// Core Auth (Screens 05 & 06)
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/logout', logout);
router.post('/logout-all', authenticate, logoutAll);
router.get('/me', authenticate, me);
router.post('/upload', authenticate, upload.single('image'), uploadImage);
router.post('/request-password-reset', validate(requestResetSchema), requestPasswordReset);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/verify-email', authenticate, verifyEmail);
router.patch('/preferences', authenticate, validate(preferencesSchema), updatePreferences);
router.delete('/account', authenticate, deleteMyAccount);

// Sessions & Devices
router.get('/sessions', authenticate, listSessions);
router.delete('/sessions/:id', authenticate, revokeSession);

// OTP Verification (Screen 07)
router.get('/verify/status', authenticate, getVerificationStatus);
router.post('/verify/request', authenticate, requestOtp);
router.post('/verify/confirm', authenticate, confirmOtp);

// Multi-Role Onboarding Engine (Screen 08)
router.get('/onboarding', authenticate, getOnboarding);
router.put('/onboarding/:journeyType', authenticate, saveOnboardingStep);
router.post('/onboarding/:journeyType/submit', authenticate, submitOnboarding);

// Account & Context Switching (Screen 09)
router.get('/context', authenticate, getAccountContext);
router.post('/context/switch', authenticate, switchAccountContext);

// Privacy, Password, MFA & Security Events (Screen 10)
router.get('/security/privacy', authenticate, getPrivacySettings);
router.patch('/security/privacy', authenticate, updatePrivacySettings);
router.post('/security/change-password', authenticate, changePassword);
router.post('/security/mfa/setup', authenticate, startMfaSetup);
router.post('/security/mfa/confirm', authenticate, confirmMfaSetup);
router.post('/security/mfa/disable', authenticate, disableMfa);
router.get('/security/events', authenticate, getSecurityEvents);
router.post('/security/deletion-request', authenticate, requestDeletion);
router.delete('/security/deletion-request', authenticate, cancelDeletionRequest);

export default router;
