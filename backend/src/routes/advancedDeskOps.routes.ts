import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import {
  getWorkspaceOpsOverview,
  updateFacilityConfig,
  joinWaitlist,
  listMyWaitlists,
  createVisitorPass,
  updateVisitorStatus,
  createParkingSlot,
  createNetworkIncident,
} from '../controllers/advancedDeskOps.controller';

const router = Router();
router.use(authenticate);

router.get('/overview', requireRole('PROVIDER', 'COMPANY', 'ADMIN'), getWorkspaceOpsOverview);
router.put('/facility/:workspaceId', requireRole('PROVIDER', 'COMPANY', 'ADMIN'), updateFacilityConfig);
router.post('/waitlist', joinWaitlist);
router.get('/waitlist/mine', listMyWaitlists);
router.post('/visitors', requireRole('PROVIDER', 'COMPANY', 'ADMIN'), createVisitorPass);
router.patch('/visitors/:id/status', requireRole('PROVIDER', 'COMPANY', 'ADMIN'), updateVisitorStatus);
router.post('/parking', requireRole('PROVIDER', 'COMPANY', 'ADMIN'), createParkingSlot);
router.post('/network-incidents', requireRole('PROVIDER', 'COMPANY', 'ADMIN'), createNetworkIncident);

export default router;
