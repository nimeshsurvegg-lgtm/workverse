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
import { authenticate, enforceNotRestricted, forbidAdminAction, optionalAuth, requireRole } from '../middleware/auth';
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
  requireRole('CANDIDATE'),
  enforceNotRestricted('RECRUITMENT'),
  validate(candidateProfileSchema),
  upsertCandidateProfile
);
router.get('/skills', listSkills);

router.get('/company/me', authenticate, requireRole('COMPANY'), getMyCompany);
router.put('/company/me', authenticate, requireRole('COMPANY'), enforceNotRestricted('RECRUITMENT'), validate(companySchema), upsertMyCompany);
router.post('/company/roles', authenticate, requireRole('COMPANY'), enforceNotRestricted('RECRUITMENT'), validate(jobRoleSchema), createJobRole);
router.delete('/company/roles/:id', authenticate, requireRole('COMPANY'), enforceNotRestricted('RECRUITMENT'), deleteJobRole);

router.get('/invitations', authenticate, forbidAdminAction('viewing private interview invitations'), listInvitations);
router.post('/invitations', authenticate, requireRole('COMPANY'), enforceNotRestricted('RECRUITMENT'), validate(createInvitationSchema), sendInvitation);
router.patch('/invitations/:id', authenticate, forbidAdminAction('accepting or rejecting interview invitations'), enforceNotRestricted('RECRUITMENT'), validate(updateInvitationStatusSchema), updateInvitationStatus);

router.get('/shortlist', authenticate, requireRole('COMPANY'), listShortlist);
router.post('/shortlist', authenticate, requireRole('COMPANY'), enforceNotRestricted('RECRUITMENT'), validate(shortlistSchema), addToShortlist);
router.delete('/shortlist/:candidateId', authenticate, requireRole('COMPANY'), enforceNotRestricted('RECRUITMENT'), removeFromShortlist);

router.get('/pipeline', authenticate, requireRole('COMPANY'), getPipeline);
router.put('/pipeline/:candidateId', authenticate, requireRole('COMPANY'), enforceNotRestricted('RECRUITMENT'), validate(pipelineStageSchema), upsertPipelineStage);

router.get('/companies', listPublicCompanies);
router.get('/blocked-companies', authenticate, requireRole('CANDIDATE'), listBlockedCompanies);
router.post('/blocked-companies', authenticate, requireRole('CANDIDATE'), validate(blockCompanySchema), blockCompany);
router.delete('/blocked-companies/:companyId', authenticate, requireRole('CANDIDATE'), unblockCompany);

router.get('/invitations/:id/messages', authenticate, forbidAdminAction('reading private interview messages'), listInvitationMessages);
router.post('/invitations/:id/messages', authenticate, forbidAdminAction('sending interview messages'), enforceNotRestricted('MESSAGING'), validate(messageSchema), sendInvitationMessage);
router.post('/skills/:skillId/verify', authenticate, requireRole('CANDIDATE'), verifyCandidateSkill);
router.get('/suggestions', authenticate, requireRole('CANDIDATE'), getCandidateSuggestions);

router.get('/company/team', authenticate, requireRole('COMPANY'), listCompanyTeam);
router.post('/company/team', authenticate, requireRole('COMPANY'), inviteCompanyMember);
router.delete('/company/team/:memberId', authenticate, requireRole('COMPANY'), removeCompanyMember);

export default router;
