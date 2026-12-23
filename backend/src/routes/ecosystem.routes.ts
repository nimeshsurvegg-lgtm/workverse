import { Router } from 'express';
import {
  unifiedSearch,
  listEvents,
  createEvent,
  toggleEventRegistration,
} from '../controllers/ecosystem.controller';
import {
  discoverNetwork,
  sendConnectionRequest,
  respondConnectionRequest,
  getWorkspaceBenefits,
} from '../controllers/ecosystemModule8.controller';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth';

const router = Router();

router.get('/search', optionalAuth, unifiedSearch);
router.get('/events', optionalAuth, listEvents);
router.post('/events', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), createEvent);
router.post('/events/:id/register', authenticate, toggleEventRegistration);

router.get('/network', authenticate, discoverNetwork);
router.post('/network/requests', authenticate, sendConnectionRequest);
router.patch('/network/requests/:id', authenticate, respondConnectionRequest);
router.get('/benefits', authenticate, getWorkspaceBenefits);

export default router;
