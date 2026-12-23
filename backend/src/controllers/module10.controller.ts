import crypto from 'crypto';
import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { recordAuditEvent } from '../utils/adminAudit';
import { createNotification } from '../services/notification.service';

export function generateTicketReference(date = new Date()): string {
  const year = date.getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `WV-SUP-${year}-${suffix}`;
}

export function deriveTicketPriority(category: string): 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT' {
  if (['SECURITY', 'PRIVACY', 'SAFETY'].includes(category.toUpperCase())) return 'URGENT';
  if (['PAYMENT', 'REFUND', 'BOOKING'].includes(category.toUpperCase())) return 'HIGH';
  if (['OTHER'].includes(category.toUpperCase())) return 'LOW';
  return 'NORMAL';
}

const DEFAULT_HELP_ARTICLES = [
  {
    slug: 'reset-password',
    title: 'How do I reset my password?',
    category: 'Account & Login',
    summary: 'Recover access securely using your registered email address.',
    content: 'Open the Sign In page, select Forgot Password, and follow the secure verification instructions sent to your registered contact address. Never share OTPs or passwords with anyone, including support staff.',
  },
  {
    slug: 'cancel-workspace-booking',
    title: 'How do I cancel a workspace booking?',
    category: 'DeskShare',
    summary: 'Review cancellation eligibility and refund policies before cancelling.',
    content: 'Open My Bookings from the DeskShare menu, select your confirmed booking, and review the cancellation window. Free cancellation applies up to 24 hours before check-in; inside 24 hours a partial demo refund policy applies.',
  },
  {
    slug: 'refund-status-pending',
    title: 'Why is my refund still pending?',
    category: 'Payments & Refunds',
    summary: 'Understand how payment gateway and demo refund statuses work.',
    content: 'Refund processing depends on the payment provider and cancellation policy. For DEMO_CARD bookings, refunds are clearly marked DEMO and no real bank transfer occurs.',
  },
  {
    slug: 'recruiters-see-bookings',
    title: 'Can recruiters see my workspace bookings?',
    category: 'Privacy & Security',
    summary: 'Your DeskShare reservations remain strictly private by default.',
    content: 'No. Workspace booking history, payment details, and personal benefit usage are private by default and are never exposed to recruiters—even within the same company.',
  },
  {
    slug: 'change-resume-visibility',
    title: 'How do I change my resume visibility?',
    category: 'Recruitment',
    summary: 'Control which employers can view or discover your resume.',
    content: 'Open Privacy & Security (Screen 60) and update Candidate Profile Visibility and Resume Preview permissions. Changes persist to PostgreSQL and are enforced server-side.',
  },
  {
    slug: 'corporate-workspace-benefits',
    title: 'How do I join a company workspace benefits programme?',
    category: 'Corporate Benefits',
    summary: 'Access corporate desk credits through your verified company membership.',
    content: 'Your company administrator must activate a workspace benefits programme and verify your company membership. Once approved, your available allowance appears under Corporate Workspace Benefits.',
  },
];

// ============================================================
// SCREEN 59 — ACCOUNT SETTINGS & PREFERENCES
// ============================================================
export async function getAccountSettings(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const [user, preferences, roleGrants, companyMemberships, ownedWorkspaces] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          avatarUrl: true,
          role: true,
          isActive: true,
          isVerified: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          mfaEnabled: true,
          activeContext: true,
          accountStatus: true,
          notifyEmail: true,
          notifyInApp: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.userPreference.upsert({
        where: { userId },
        create: { userId },
        update: {},
      }),
      prisma.userRoleGrant.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      prisma.companyMember.findMany({
        where: { userId },
        include: { company: { select: { id: true, name: true, industry: true, location: true, isVerified: true } } },
      }),
      prisma.workspace.findMany({
        where: { ownerId: userId },
        select: { id: true, name: true, city: true, isVerified: true },
      }),
    ]);

    res.json({ user, preferences, roleGrants, companyMemberships, ownedWorkspaces });
  } catch {
    res.status(500).json({ error: 'Failed to load account settings' });
  }
}

export async function updateAccountProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const fullName = String(req.body.fullName || '').trim();
    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { fullName },
      select: { id: true, fullName: true, email: true, updatedAt: true },
    });

    await recordAuditEvent({
      actorId: userId,
      actorRole: req.user!.role,
      action: 'UPDATE_ACCOUNT_PROFILE',
      targetType: 'USER',
      targetId: userId,
      sourceModule: 'ACCOUNT',
      reason: 'Updated personal display name',
    });

    res.json({ user: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update profile' });
  }
}

export async function updateUserPreferences(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const allowedThemes = ['light', 'dark', 'system'];
    const allowedDensity = ['compact', 'comfortable'];
    const data: Record<string, unknown> = {};

    if (typeof req.body.timezone === 'string' && req.body.timezone.length <= 60) {
      data.timezone = req.body.timezone;
    }
    if (typeof req.body.dateFormat === 'string' && req.body.dateFormat.length <= 20) {
      data.dateFormat = req.body.dateFormat;
    }
    if (req.body.timeFormat === '12h' || req.body.timeFormat === '24h') {
      data.timeFormat = req.body.timeFormat;
    }
    if (allowedThemes.includes(String(req.body.theme))) {
      data.theme = req.body.theme;
    }
    if (allowedDensity.includes(String(req.body.displayDensity))) {
      data.displayDensity = req.body.displayDensity;
    }
    if (typeof req.body.reducedMotion === 'boolean') {
      data.reducedMotion = req.body.reducedMotion;
    }
    if (typeof req.body.defaultLandingPage === 'string' && req.body.defaultLandingPage.startsWith('/')) {
      data.defaultLandingPage = req.body.defaultLandingPage;
    }
    if (req.body.notificationChannels && typeof req.body.notificationChannels === 'object') {
      // Enforce mandatory security in-app notifications
      data.notificationChannels = {
        ...req.body.notificationChannels,
        securityInApp: true,
      };
    }

    const preferences = await prisma.userPreference.upsert({
      where: { userId },
      create: { userId, ...(data as object) },
      update: data as object,
    });

    await recordAuditEvent({
      actorId: userId,
      actorRole: req.user!.role,
      action: 'UPDATE_PREFERENCES',
      targetType: 'USER_PREFERENCE',
      targetId: userId,
      sourceModule: 'ACCOUNT',
      reason: 'Updated display, regional, or notification channel preferences',
    });

    res.json({ preferences });
  } catch {
    res.status(500).json({ error: 'Failed to save preferences' });
  }
}

export async function exportPersonalData(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const [user, preferences, candidateProfile, bookings, reviews, eventRegistrations, supportTickets] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          role: true,
          isVerified: true,
          activeContext: true,
          privacySettings: true,
          createdAt: true,
        },
      }),
      prisma.userPreference.findUnique({ where: { userId } }),
      prisma.candidateProfile.findUnique({
        where: { userId },
        select: { headline: true, bio: true, preferredLocation: true, visibility: true, yearsExperience: true },
      }),
      prisma.booking.findMany({
        where: { userId },
        select: { bookingRef: true, bookingDate: true, startTime: true, endTime: true, totalPrice: true, status: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.review.findMany({
        where: { userId },
        select: { rating: true, comment: true, createdAt: true },
      }),
      prisma.eventRegistration.findMany({
        where: { userId },
        include: { event: { select: { title: true, city: true, eventDate: true } } },
      }),
      prisma.supportTicket.findMany({
        where: { requesterId: userId },
        select: { reference: true, category: true, subject: true, status: true, createdAt: true },
      }),
    ]);

    await recordAuditEvent({
      actorId: userId,
      actorRole: req.user!.role,
      action: 'PERSONAL_DATA_EXPORT',
      targetType: 'USER',
      targetId: userId,
      sourceModule: 'ACCOUNT',
      reason: 'User downloaded personal data export (JSON)',
    });

    res.json({
      exportedAt: new Date().toISOString(),
      notice: 'Contains only records owned by the authenticated account. Third-party private data and internal admin notes are excluded.',
      account: user,
      preferences,
      candidateProfile,
      bookings,
      reviews,
      eventRegistrations,
      supportTickets,
    });
  } catch {
    res.status(500).json({ error: 'Failed to export personal data' });
  }
}

// ============================================================
// SCREEN 61 — NOTIFICATION PREFERENCES & ACTIONS
// ============================================================
export async function toggleNotificationRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const isRead = Boolean(req.body.isRead);
    await prisma.notification.updateMany({
      where: { id, userId: req.user!.userId },
      data: { isRead },
    });
    res.json({ success: true, isRead });
  } catch {
    res.status(500).json({ error: 'Failed to update notification' });
  }
}

export async function deleteNotification(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    await prisma.notification.deleteMany({
      where: { id, userId: req.user!.userId },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete notification' });
  }
}

// ============================================================
// SCREEN 62 — HELP CENTRE & SUPPORT TICKETS
// ============================================================
export async function listHelpArticles(req: AuthRequest, res: Response): Promise<void> {
  try {
    const existingCount = await prisma.helpArticle.count();
    if (existingCount === 0) {
      await prisma.helpArticle.createMany({
        data: DEFAULT_HELP_ARTICLES,
        skipDuplicates: true,
      });
    }

    const q = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim();
    const where: Record<string, unknown> = { status: 'PUBLISHED' };
    if (category && category !== 'ALL') where.category = category;
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { summary: { contains: q, mode: 'insensitive' } },
        { content: { contains: q, mode: 'insensitive' } },
      ];
    }

    const articles = await prisma.helpArticle.findMany({
      where: where as object,
      orderBy: { publishedAt: 'asc' },
    });

    const categories = Array.from(new Set(DEFAULT_HELP_ARTICLES.map((a) => a.category)));
    res.json({ articles, categories });
  } catch {
    res.status(500).json({ error: 'Failed to load help articles' });
  }
}

export async function listMyTickets(req: AuthRequest, res: Response): Promise<void> {
  try {
    const statusFilter = String(req.query.status || '');
    const where: Record<string, unknown> = { requesterId: req.user!.userId };
    if (statusFilter && statusFilter !== 'ALL') where.status = statusFilter;

    const tickets = await prisma.supportTicket.findMany({
      where: where as object,
      include: { _count: { select: { messages: true } } },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({ tickets });
  } catch {
    res.status(500).json({ error: 'Failed to load support tickets' });
  }
}

export async function createSupportTicket(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const category = String(req.body.category || 'OTHER').toUpperCase();
    const subject = String(req.body.subject || '').trim();
    const description = String(req.body.description || '').trim();

    if (subject.length < 4 || description.length < 10) {
      res.status(400).json({ error: 'Please provide a clear subject and description (at least 10 characters).' });
      return;
    }

    const priority = deriveTicketPriority(category);
    const reference = generateTicketReference();
    const author = await prisma.user.findUnique({ where: { id: userId }, select: { fullName: true } });

    const ticket = await prisma.supportTicket.create({
      data: {
        reference,
        requesterId: userId,
        category,
        subject,
        description,
        relatedEntityType: req.body.relatedEntityType || null,
        relatedEntityId: req.body.relatedEntityId || null,
        priority,
        status: 'OPEN',
        messages: {
          create: {
            authorId: userId,
            authorName: author?.fullName || 'User',
            content: description,
            visibility: 'EXTERNAL',
          },
        },
      },
      include: { messages: true },
    });

    await createNotification({
      userId,
      type: 'SYSTEM',
      title: `Support Ticket Created (${reference})`,
      message: `We received your request: "${subject}".`,
      link: '/support',
    });

    await recordAuditEvent({
      actorId: userId,
      actorRole: req.user!.role,
      action: 'CREATE_SUPPORT_TICKET',
      targetType: 'SUPPORT_TICKET',
      targetId: ticket.id,
      sourceModule: 'SUPPORT',
      reason: `${category}: ${subject}`,
    });

    res.status(201).json({ ticket });
  } catch {
    res.status(500).json({ error: 'Failed to create support ticket' });
  }
}

export async function getTicketDetail(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const isAdmin = req.user!.role === 'ADMIN';
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      include: {
        messages: {
          where: isAdmin ? undefined : { visibility: 'EXTERNAL' },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }
    if (!isAdmin && ticket.requesterId !== req.user!.userId) {
      res.status(403).json({ error: 'You do not have access to this support ticket.' });
      return;
    }
    res.json({ ticket });
  } catch {
    res.status(500).json({ error: 'Failed to load ticket' });
  }
}

export async function replyToTicket(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const content = String(req.body.content || '').trim();
    if (content.length < 2) {
      res.status(400).json({ error: 'Reply cannot be empty.' });
      return;
    }

    const isAdmin = req.user!.role === 'ADMIN';
    const ticket = await prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }
    if (!isAdmin && ticket.requesterId !== req.user!.userId) {
      res.status(403).json({ error: 'You do not have access to this support ticket.' });
      return;
    }

    const author = await prisma.user.findUnique({ where: { id: req.user!.userId }, select: { fullName: true } });
    const message = await prisma.supportMessage.create({
      data: {
        ticketId: id,
        authorId: req.user!.userId,
        authorName: author?.fullName || (isAdmin ? 'WORKVERSE Support' : 'User'),
        content,
        visibility: isAdmin && req.body.internal ? 'INTERNAL' : 'EXTERNAL',
      },
    });

    await prisma.supportTicket.update({
      where: { id },
      data: { updatedAt: new Date(), status: isAdmin ? 'WAITING_FOR_USER' : 'IN_PROGRESS' },
    });

    res.status(201).json({ message });
  } catch {
    res.status(500).json({ error: 'Failed to post reply' });
  }
}
