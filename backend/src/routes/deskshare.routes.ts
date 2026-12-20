import { Router } from 'express';
import {
  listWorkspaces,
  listNearbyWorkspaces,
  getWorkspaceById,
  listMyWorkspaces,
  createWorkspace,
  updateWorkspace,
  createListing,
  deleteListing,
  setAvailability,
  createBooking,
  listMyBookings,
  listProviderBookings,
  cancelBooking,
  createReview,
  respondToReview,
  createReport,
  checkInBooking,
  listSavedWorkspaces,
  toggleSaveWorkspace,
  createDesk,
  updateDeskStatus,
} from '../controllers/deskshare.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  workspaceSchema,
  listingSchema,
  availabilitySchema,
  createBookingSchema,
  reviewSchema,
  reviewResponseSchema,
  reportSchema,
  checkInSchema,
} from '../validators/schemas';

const router = Router();

router.get('/workspaces', listWorkspaces);
router.get('/workspaces/nearby', listNearbyWorkspaces);
router.get('/workspaces/mine', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), listMyWorkspaces);
router.get('/workspaces/:id', getWorkspaceById);
router.post('/workspaces', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), validate(workspaceSchema), createWorkspace);
router.put('/workspaces/:id', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), validate(workspaceSchema), updateWorkspace);

router.post('/listings', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), validate(listingSchema), createListing);
router.delete('/listings/:id', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), deleteListing);
router.put('/listings/:listingId/availability', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), validate(availabilitySchema), setAvailability);

router.get('/bookings/mine', authenticate, listMyBookings);
router.get('/bookings/provider', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), listProviderBookings);
router.post('/bookings', authenticate, validate(createBookingSchema), createBooking);
router.patch('/bookings/:id/cancel', authenticate, cancelBooking);
router.post('/bookings/:id/checkin', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), validate(checkInSchema), checkInBooking);

router.get('/saved', authenticate, listSavedWorkspaces);
router.post('/saved/:workspaceId', authenticate, toggleSaveWorkspace);

router.post('/workspaces/:id/desks', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), createDesk);
router.patch('/desks/:deskId', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), updateDeskStatus);

router.post('/reviews', authenticate, validate(reviewSchema), createReview);
router.post('/reviews/:id/respond', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), validate(reviewResponseSchema), respondToReview);
router.post('/reports', authenticate, validate(reportSchema), createReport);

export default router;
