import { Router } from 'express';
import {
  listUsers,
  toggleUserStatus,
  listCompanies,
  verifyCompany,
  listAllWorkspaces,
  verifyWorkspace,
  listAllBookings,
  listReviews,
  deleteReview,
  getAnalytics,
  listAuditLogs,
  listReports,
  resolveReport,
  getSettings,
  updateSettings,
} from '../controllers/admin.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { platformSettingSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/analytics', getAnalytics);
router.get('/users', listUsers);
router.patch('/users/:id/toggle', toggleUserStatus);
router.get('/companies', listCompanies);
router.patch('/companies/:id/verify', verifyCompany);
router.get('/workspaces', listAllWorkspaces);
router.patch('/workspaces/:id/verify', verifyWorkspace);
router.get('/bookings', listAllBookings);
router.get('/reviews', listReviews);
router.delete('/reviews/:id', deleteReview);
router.get('/audit-logs', listAuditLogs);
router.get('/reports', listReports);
router.patch('/reports/:id', resolveReport);
router.get('/settings', getSettings);
router.put('/settings', validate(platformSettingSchema), updateSettings);

export default router;
