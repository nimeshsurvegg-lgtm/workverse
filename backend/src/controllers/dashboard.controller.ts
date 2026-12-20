import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';

export async function getDashboardStats(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { userId, role } = req.user;

    if (role === 'CANDIDATE') {
      const profile = await prisma.candidateProfile.findUnique({
        where: { userId },
        include: { skills: true },
      });
      const [pendingInvites, totalInvites, activeBookings] = await Promise.all([
        profile
          ? prisma.interviewInvitation.count({ where: { candidateId: profile.id, status: 'PENDING' } })
          : 0,
        profile ? prisma.interviewInvitation.count({ where: { candidateId: profile.id } }) : 0,
        prisma.booking.count({ where: { userId, status: 'CONFIRMED' } }),
      ]);

      res.json({
        stats: {
          pendingInvites,
          totalInvites,
          activeBookings,
          skillsCount: profile?.skills.length || 0,
          visibility: profile?.visibility || 'PUBLIC',
        },
      });
      return;
    }

    if (role === 'COMPANY') {
      const membership = await prisma.companyMember.findFirst({
        where: { userId },
        include: { company: true },
      });
      const companyId = membership?.companyId;
      const [sentInvites, acceptedInvites, jobRoles, workspaces, myBookings] = await Promise.all([
        companyId ? prisma.interviewInvitation.count({ where: { companyId } }) : 0,
        companyId
          ? prisma.interviewInvitation.count({
              where: { companyId, status: { in: ['ACCEPTED', 'SCHEDULED'] } },
            })
          : 0,
        companyId ? prisma.jobRole.count({ where: { companyId, isActive: true } }) : 0,
        prisma.workspace.count({ where: { ownerId: userId } }),
        prisma.booking.count({
          where: { listing: { workspace: { ownerId: userId } }, status: 'CONFIRMED' },
        }),
      ]);

      res.json({
        stats: {
          sentInvites,
          acceptedInvites,
          jobRoles,
          workspaces,
          deskBookings: myBookings,
          isVerified: membership?.company.isVerified || false,
        },
      });
      return;
    }

    if (role === 'PROVIDER') {
      const [workspaces, listings, confirmedBookings, revenueAgg] = await Promise.all([
        prisma.workspace.count({ where: { ownerId: userId } }),
        prisma.workspaceListing.count({ where: { workspace: { ownerId: userId } } }),
        prisma.booking.count({
          where: { listing: { workspace: { ownerId: userId } }, status: 'CONFIRMED' },
        }),
        prisma.booking.aggregate({
          where: { listing: { workspace: { ownerId: userId } }, status: { not: 'CANCELLED' } },
          _sum: { totalPrice: true },
        }),
      ]);

      res.json({
        stats: {
          workspaces,
          listings,
          confirmedBookings,
          totalRevenue: revenueAgg._sum.totalPrice || 0,
        },
      });
      return;
    }

    // ADMIN
    const [users, companies, workspaces, bookings, invitations] = await Promise.all([
      prisma.user.count(),
      prisma.company.count(),
      prisma.workspace.count(),
      prisma.booking.count(),
      prisma.interviewInvitation.count(),
    ]);

    res.json({
      stats: { users, companies, workspaces, bookings, invitations },
    });
  } catch (err) {
    console.error('getDashboardStats error:', err);
    res.status(500).json({ error: 'Failed to load dashboard statistics' });
  }
}

export async function listNotifications(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    res.json({ notifications });
  } catch {
    res.status(500).json({ error: 'Failed to load notifications' });
  }
}

export async function markNotificationRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    await prisma.notification.updateMany({
      where: { id, userId: req.user.userId },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to update notification' });
  }
}

export async function markAllNotificationsRead(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    await prisma.notification.updateMany({
      where: { userId: req.user.userId, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to mark notifications read' });
  }
}
