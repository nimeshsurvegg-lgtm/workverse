import { Router } from 'express';
import multer from 'multer';
import {
  getCandidateDashboard,
  getMyCandidateProfile,
  updateMyCandidateProfile,
  getCandidatePreferences,
  updateCandidatePreferences,
  listCandidateResumes,
  uploadCandidateResume,
  updateCandidateResume,
  downloadCandidateResume,
  deleteCandidateResume,
  getCandidateInvitations,
  getCandidateActivity,
  getCandidateConversations,
} from '../controllers/candidateModule3.controller';
import { authenticate } from '../middleware/auth';

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

router.get('/dashboard', authenticate, getCandidateDashboard);
router.get('/profile', authenticate, getMyCandidateProfile);
router.put('/profile', authenticate, updateMyCandidateProfile);
router.get('/preferences', authenticate, getCandidatePreferences);
router.put('/preferences', authenticate, updateCandidatePreferences);

router.get('/resumes', authenticate, listCandidateResumes);
router.post('/resumes', authenticate, resumeUpload.single('file'), uploadCandidateResume);
router.patch('/resumes/:id', authenticate, updateCandidateResume);
router.get('/resumes/:id/download', authenticate, downloadCandidateResume);
router.delete('/resumes/:id', authenticate, deleteCandidateResume);

router.get('/invitations', authenticate, getCandidateInvitations);
router.get('/activity', authenticate, getCandidateActivity);
router.get('/conversations', authenticate, getCandidateConversations);

export default router;
