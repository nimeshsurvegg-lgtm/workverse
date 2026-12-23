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
import { authenticate, enforceNotRestricted, forbidAdminAction, requireRole } from '../middleware/auth';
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
router.get('/workspaces/mine', authenticate, requireRole('COMPANY', 'PROVIDER'), listMyWorkspaces);
router.get('/workspaces/:id', getWorkspaceById);
router.post('/workspaces', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), validate(workspaceSchema), createWorkspace);
router.put('/workspaces/:id', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), validate(workspaceSchema), updateWorkspace);

router.post('/listings', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), validate(listingSchema), createListing);
router.delete('/listings/:id', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), deleteListing);
router.put('/listings/:listingId/availability', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), validate(availabilitySchema), setAvailability);

router.get('/bookings/mine', authenticate, forbidAdminAction('viewing customer bookings'), listMyBookings);
router.get('/bookings/provider', authenticate, requireRole('COMPANY', 'PROVIDER'), listProviderBookings);
router.post('/bookings', authenticate, forbidAdminAction('booking a workspace'), enforceNotRestricted('BOOKING'), validate(createBookingSchema), createBooking);
router.patch('/bookings/:id/cancel', authenticate, forbidAdminAction('cancelling a customer booking'), cancelBooking);
router.post('/bookings/:id/checkin', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), validate(checkInSchema), checkInBooking);

router.get('/saved', authenticate, forbidAdminAction('managing saved workspaces'), listSavedWorkspaces);
router.post('/saved/:workspaceId', authenticate, forbidAdminAction('saving a workspace'), toggleSaveWorkspace);

router.post('/workspaces/:id/desks', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), createDesk);
router.patch('/desks/:deskId', authenticate, requireRole('COMPANY', 'PROVIDER'), enforceNotRestricted('PROVIDER'), updateDeskStatus);

router.post('/reviews', authenticate, forbidAdminAction('submitting customer reviews'), validate(reviewSchema), createReview);
router.post('/reviews/:id/respond', authenticate, requireRole('COMPANY', 'PROVIDER'), validate(reviewResponseSchema), respondToReview);
router.post('/reports', authenticate, validate(reportSchema), createReport);

export default router;
