import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  getHomepage,
  getFeaturedOpportunities,
  getFeaturedWorkspaces,
  getFeaturedEvents,
  getAbout,
  getHowItWorks,
  getPricing,
  submitEnquiry,
  subscribeNewsletter,
  recordAnalyticsEvent,
} from '../controllers/public.controller';

const router = Router();

const publicFormLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions from this IP. Please try again later.' },
});

router.get('/homepage', getHomepage);
router.get('/featured/opportunities', getFeaturedOpportunities);
router.get('/featured/workspaces', getFeaturedWorkspaces);
router.get('/featured/events', getFeaturedEvents);
router.get('/about', getAbout);
router.get('/how-it-works', getHowItWorks);
router.get('/pricing', getPricing);
router.post('/enquiries', publicFormLimiter, submitEnquiry);
router.post('/newsletter', publicFormLimiter, subscribeNewsletter);
router.post('/analytics', recordAnalyticsEvent);

export default router;
