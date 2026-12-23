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
import {
  getAdminContext,
  getDashboardOverview,
  listAdminUsers,
  getAdminUserDetail,
  suspendAdminUser,
  reactivateAdminUser,
  revokeUserSessions,
  listAdminBusinesses,
  decideBusinessVerification,
  getModerationOverview,
  moderateReview,
  resolveDisputeAdmin,
  getAdminFinanceOverview,
  requestFinanceApproval,
  getAuditEvents,
  verifyAuditChain,
  exportAdminReport,
  listCompanyChangeRequests,
  decideCompanyChangeRequest,
  decideCompanyCapability,
  listUserRestrictions,
  createUserRestriction,
  restoreUserRestriction,
} from '../controllers/adminModule9.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { platformSettingSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

// Admin RBAC context
router.get('/context', getAdminContext);

// Screen 53 — Dashboard
router.get('/dashboard/overview', getDashboardOverview);
router.get('/analytics', getAnalytics);

// Screen 54 — User Management
router.get('/users', listAdminUsers);
router.get('/users/legacy', listUsers);
router.get('/users/:id', getAdminUserDetail);
router.post('/users/:id/suspend', suspendAdminUser);
router.post('/users/:id/reactivate', reactivateAdminUser);
router.post('/users/:id/revoke-sessions', revokeUserSessions);
router.patch('/users/:id/toggle', toggleUserStatus);

// Screen 55 — Companies & Providers
router.get('/businesses', listAdminBusinesses);
router.post('/businesses/:id/decision', decideBusinessVerification);
router.post('/companies/:id/capability-decision', decideCompanyCapability);
router.get('/change-requests', listCompanyChangeRequests);
router.post('/change-requests/:id/decide', decideCompanyChangeRequest);
router.get('/companies', listCompanies);
router.patch('/companies/:id/verify', verifyCompany);
router.get('/workspaces', listAllWorkspaces);
router.patch('/workspaces/:id/verify', verifyWorkspace);

// Granular User Restrictions (Module 5)
router.get('/restrictions', listUserRestrictions);
router.post('/users/:id/restrict', createUserRestriction);
router.post('/restrictions/:id/restore', restoreUserRestriction);

// Screen 56 — Marketplace Moderation
router.get('/moderation/overview', getModerationOverview);
router.patch('/moderation/reviews/:id', moderateReview);
router.patch('/moderation/disputes/:id', resolveDisputeAdmin);
router.get('/reviews', listReviews);
router.delete('/reviews/:id', deleteReview);
router.get('/reports', listReports);
router.patch('/reports/:id', resolveReport);

// Screen 57 — Financial & Booking Management
router.get('/finance/overview', getAdminFinanceOverview);
router.post('/finance/approvals', requestFinanceApproval);
router.get('/bookings', listAllBookings);

// Screen 58 — Reports & Tamper-Evident Audit Logs
router.get('/audit', getAuditEvents);
router.post('/audit/verify-chain', verifyAuditChain);
router.get('/reports/export/:type', exportAdminReport);
router.get('/audit-logs', listAuditLogs);

// Platform Settings
router.get('/settings', getSettings);
router.put('/settings', validate(platformSettingSchema), updateSettings);

export default router;
