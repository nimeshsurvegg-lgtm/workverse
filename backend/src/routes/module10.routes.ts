import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getAccountSettings,
  updateAccountProfile,
  updateUserPreferences,
  exportPersonalData,
  toggleNotificationRead,
  deleteNotification,
  listHelpArticles,
  listMyTickets,
  createSupportTicket,
  getTicketDetail,
  replyToTicket,
} from '../controllers/module10.controller';

export const accountRouter = Router();
accountRouter.use(authenticate);
accountRouter.get('/settings', getAccountSettings);
accountRouter.patch('/profile', updateAccountProfile);
accountRouter.patch('/preferences', updateUserPreferences);
accountRouter.post('/data-export', exportPersonalData);
accountRouter.patch('/notifications/:id/read', toggleNotificationRead);
accountRouter.delete('/notifications/:id', deleteNotification);

export const supportRouter = Router();
supportRouter.get('/help/articles', listHelpArticles);
supportRouter.get('/tickets', authenticate, listMyTickets);
supportRouter.post('/tickets', authenticate, createSupportTicket);
supportRouter.get('/tickets/:id', authenticate, getTicketDetail);
supportRouter.post('/tickets/:id/messages', authenticate, replyToTicket);
