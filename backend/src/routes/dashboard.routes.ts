import { Router } from 'express';
import {
  getDashboardStats,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/stats', authenticate, getDashboardStats);
router.get('/notifications', authenticate, listNotifications);
router.patch('/notifications/read-all', authenticate, markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticate, markNotificationRead);

export default router;
