import { Router } from 'express';
import {
  getProviderDashboard,
  getProviderListings,
  toggleProviderWorkspaceActive,
  getProviderInventory,
  updateProviderDeskStatus,
  updateWorkspaceOpsRules,
  getProviderBookings,
  verifyAccessCode,
  getAccessHistory,
  getProviderAnalyticsAndReviews,
} from '../controllers/providerModule6.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();
const guard = [authenticate, requireRole('PROVIDER', 'COMPANY', 'ADMIN')];

router.get('/dashboard', ...guard, getProviderDashboard);
router.get('/listings', ...guard, getProviderListings);
router.patch('/listings/:id/toggle', ...guard, toggleProviderWorkspaceActive);

router.get('/inventory', ...guard, getProviderInventory);
router.patch('/inventory/:deskId', ...guard, updateProviderDeskStatus);

router.patch('/availability/:id', ...guard, updateWorkspaceOpsRules);
router.get('/bookings', ...guard, getProviderBookings);

router.post('/access/verify', ...guard, verifyAccessCode);
router.get('/access/history', ...guard, getAccessHistory);

router.get('/analytics', ...guard, getProviderAnalyticsAndReviews);

export default router;
