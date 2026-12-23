import { Router } from 'express';
import {
  getCompanyDashboard,
  getCompanyProfile,
  updateCompanyProfile,
  getCompanyTeam,
  getCompanySpaces,
  toggleCompanySpaceMarketplace,
  getCompanyAnalytics,
} from '../controllers/companyModule7.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
const guard = [authenticate, requireRole('COMPANY', 'ADMIN')];

router.get('/dashboard', ...guard, getCompanyDashboard);
router.get('/profile', ...guard, getCompanyProfile);
router.patch('/profile', ...guard, updateCompanyProfile);
router.get('/team', ...guard, getCompanyTeam);
router.get('/spaces', ...guard, getCompanySpaces);
router.post('/spaces/:workspaceId/toggle', ...guard, toggleCompanySpaceMarketplace);
router.get('/analytics', ...guard, getCompanyAnalytics);

export default router;
