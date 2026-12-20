import { Router } from 'express';
import {
  unifiedSearch,
  listEvents,
  createEvent,
  toggleEventRegistration,
} from '../controllers/ecosystem.controller';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth';

const router = Router();

router.get('/search', optionalAuth, unifiedSearch);
router.get('/events', optionalAuth, listEvents);
router.post('/events', authenticate, requireRole('COMPANY', 'PROVIDER', 'ADMIN'), createEvent);
router.post('/events/:id/register', authenticate, toggleEventRegistration);

export default router;
