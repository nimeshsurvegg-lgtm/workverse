import { Router } from 'express';
import {
  checkBookingConflictEndpoint,
  getWorkspaceAvailability,
  createHold,
  releaseHold,
  checkOutBooking,
  extendBooking,
  getBookingDetail,
  uploadEvidence,
  createDispute,
  respondDispute,
  listProviderBlocks,
  blockCustomer,
  unblockCustomer,
  listOverdueBookings,
} from '../controllers/operations.controller';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth';

const router = Router();

router.get('/check-conflict', authenticate, checkBookingConflictEndpoint);
router.get('/workspaces/:id/availability', optionalAuth, getWorkspaceAvailability);

router.post('/holds', authenticate, createHold);
router.delete('/holds/:holdId', authenticate, releaseHold);

router.get('/bookings/:id', authenticate, getBookingDetail);
router.post('/bookings/:id/checkout', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), checkOutBooking);
router.post('/bookings/:id/extend', authenticate, extendBooking);
router.post('/bookings/:id/evidence', authenticate, uploadEvidence);
router.post('/bookings/:id/disputes', authenticate, createDispute);

router.patch('/disputes/:id/respond', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), respondDispute);

router.get('/blocks', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), listProviderBlocks);
router.post('/blocks', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), blockCustomer);
router.delete('/blocks/:userId', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), unblockCustomer);

router.get('/overdue', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), listOverdueBookings);

export default router;
