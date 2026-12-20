import { Router } from 'express';
import {
  listCandidates,
  getCandidateById,
  upsertCandidateProfile,
  listSkills,
  getMyCompany,
  upsertMyCompany,
  createJobRole,
  deleteJobRole,
  sendInvitation,
  listInvitations,
  updateInvitationStatus,
  listShortlist,
  addToShortlist,
  removeFromShortlist,
  getPipeline,
  upsertPipelineStage,
  listPublicCompanies,
  listBlockedCompanies,
  blockCompany,
  unblockCompany,
  listInvitationMessages,
  sendInvitationMessage,
  verifyCandidateSkill,
  getCandidateSuggestions,
  listCompanyTeam,
  inviteCompanyMember,
  removeCompanyMember,
} from '../controllers/recruitment.controller';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  candidateProfileSchema,
  companySchema,
  jobRoleSchema,
  createInvitationSchema,
  updateInvitationStatusSchema,
  shortlistSchema,
  pipelineStageSchema,
  blockCompanySchema,
  messageSchema,
} from '../validators/schemas';

const router = Router();

router.get('/candidates', optionalAuth, listCandidates);
router.get('/candidates/:id', optionalAuth, getCandidateById);
router.put(
  '/candidates/me',
  authenticate,
  requireRole('CANDIDATE', 'ADMIN'),
  validate(candidateProfileSchema),
  upsertCandidateProfile
);
router.get('/skills', listSkills);

router.get('/company/me', authenticate, requireRole('COMPANY', 'ADMIN'), getMyCompany);
router.put('/company/me', authenticate, requireRole('COMPANY', 'ADMIN'), validate(companySchema), upsertMyCompany);
router.post('/company/roles', authenticate, requireRole('COMPANY', 'ADMIN'), validate(jobRoleSchema), createJobRole);
router.delete('/company/roles/:id', authenticate, requireRole('COMPANY', 'ADMIN'), deleteJobRole);

router.get('/invitations', authenticate, listInvitations);
router.post('/invitations', authenticate, requireRole('COMPANY', 'ADMIN'), validate(createInvitationSchema), sendInvitation);
router.patch('/invitations/:id', authenticate, validate(updateInvitationStatusSchema), updateInvitationStatus);

router.get('/shortlist', authenticate, requireRole('COMPANY', 'ADMIN'), listShortlist);
router.post('/shortlist', authenticate, requireRole('COMPANY', 'ADMIN'), validate(shortlistSchema), addToShortlist);
router.delete('/shortlist/:candidateId', authenticate, requireRole('COMPANY', 'ADMIN'), removeFromShortlist);

router.get('/pipeline', authenticate, requireRole('COMPANY', 'ADMIN'), getPipeline);
router.put('/pipeline/:candidateId', authenticate, requireRole('COMPANY', 'ADMIN'), validate(pipelineStageSchema), upsertPipelineStage);

router.get('/companies', listPublicCompanies);
router.get('/blocked-companies', authenticate, requireRole('CANDIDATE', 'ADMIN'), listBlockedCompanies);
router.post('/blocked-companies', authenticate, requireRole('CANDIDATE', 'ADMIN'), validate(blockCompanySchema), blockCompany);
router.delete('/blocked-companies/:companyId', authenticate, requireRole('CANDIDATE', 'ADMIN'), unblockCompany);

router.get('/invitations/:id/messages', authenticate, listInvitationMessages);
router.post('/invitations/:id/messages', authenticate, validate(messageSchema), sendInvitationMessage);
router.post('/skills/:skillId/verify', authenticate, requireRole('CANDIDATE', 'ADMIN'), verifyCandidateSkill);
router.get('/suggestions', authenticate, requireRole('CANDIDATE', 'ADMIN'), getCandidateSuggestions);

router.get('/company/team', authenticate, requireRole('COMPANY', 'ADMIN'), listCompanyTeam);
router.post('/company/team', authenticate, requireRole('COMPANY', 'ADMIN'), inviteCompanyMember);
router.delete('/company/team/:memberId', authenticate, requireRole('COMPANY', 'ADMIN'), removeCompanyMember);

export default router;
