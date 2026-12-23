import { Router } from 'express';
import {
  getRecruiterDashboard,
  searchTalent,
  listSavedSearches,
  createSavedSearch,
  deleteSavedSearch,
  getRecruiterCandidateDetail,
  addCandidateInternalNote,
  addCandidateTag,
  removeCandidateTag,
  getRecruiterShortlists,
  getRecruiterInterviews,
  submitInterviewFeedback,
  getRecruiterPipeline,
  transitionPipelineStage,
  getRecruiterAnalytics,
  exportRecruiterAnalyticsCsv,
  getRecruiterConversations,
  getRecruiterTeam,
  createRecruiterInvitation,
} from '../controllers/recruiterModule4.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
const guard = [authenticate, requireRole('COMPANY', 'ADMIN')];

router.get('/dashboard', ...guard, getRecruiterDashboard);
router.get('/talent', ...guard, searchTalent);
router.get('/talent/:candidateId', ...guard, getRecruiterCandidateDetail);
router.get('/searches', ...guard, listSavedSearches);
router.post('/searches', ...guard, createSavedSearch);
router.delete('/searches/:id', ...guard, deleteSavedSearch);

router.post('/candidates/:candidateId/notes', ...guard, addCandidateInternalNote);
router.post('/candidates/:candidateId/tags', ...guard, addCandidateTag);
router.delete('/candidates/:candidateId/tags/:tag', ...guard, removeCandidateTag);

router.get('/shortlists', ...guard, getRecruiterShortlists);
router.post('/invitations', ...guard, createRecruiterInvitation);
router.get('/interviews', ...guard, getRecruiterInterviews);
router.post('/interviews/:id/feedback', ...guard, submitInterviewFeedback);

router.get('/pipeline', ...guard, getRecruiterPipeline);
router.post('/pipeline/transition', ...guard, transitionPipelineStage);

router.get('/analytics', ...guard, getRecruiterAnalytics);
router.get('/analytics/export', ...guard, exportRecruiterAnalyticsCsv);
router.get('/conversations', ...guard, getRecruiterConversations);
router.get('/team', ...guard, getRecruiterTeam);

export default router;
