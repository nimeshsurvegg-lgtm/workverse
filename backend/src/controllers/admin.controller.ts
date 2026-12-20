import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notification.service';

export async function listUsers(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ users });
  } catch {
    res.status(500).json({ error: 'Failed to load users' });
  }
}

async function logAdminAction(
  adminId: string | undefined,
  action: string,
  targetType: string,
  targetId: string,
  details?: string
) {
  if (!adminId) return;
  await prisma.adminAction
    .create({ data: { adminId, action, targetType, targetId, details } })
    .catch(() => {});
}

export async function toggleUserStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
      select: { id: true, isActive: true },
    });
    await logAdminAction(
      req.user?.userId,
      updated.isActive ? 'REACTIVATE_USER' : 'SUSPEND_USER',
      'USER',
      id
    );
    res.json({ user: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update user status' });
  }
}

export async function listCompanies(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const companies = await prisma.company.findMany({
      include: {
        _count: { select: { members: true, invitations: true, workspaces: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ companies });
  } catch {
    res.status(500).json({ error: 'Failed to load companies' });
  }
}

export async function verifyCompany(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const company = await prisma.company.findUnique({
      where: { id },
      include: { members: true },
    });
    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }
    const updated = await prisma.company.update({
      where: { id },
      data: { isVerified: !company.isVerified },
    });

    for (const member of company.members) {
      await createNotification({
        userId: member.userId,
        type: 'VERIFICATION',
        title: updated.isVerified ? 'Company Verified' : 'Company Verification Revoked',
        message: `${company.name} verification status is now ${updated.isVerified ? 'Verified' : 'Pending'}.`,
        link: '/dashboard',
      });
    }

    await logAdminAction(
      req.user?.userId,
      updated.isVerified ? 'VERIFY_COMPANY' : 'UNVERIFY_COMPANY',
      'COMPANY',
      id,
      company.name
    );

    res.json({ company: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update company verification' });
  }
}

export async function listAllWorkspaces(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const workspaces = await prisma.workspace.findMany({
      include: {
        owner: { select: { fullName: true, email: true } },
        _count: { select: { listings: true, reviews: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ workspaces });
  } catch {
    res.status(500).json({ error: 'Failed to load workspaces' });
  }
}

export async function verifyWorkspace(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const workspace = await prisma.workspace.findUnique({ where: { id } });
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }
    const updated = await prisma.workspace.update({
      where: { id },
      data: { isVerified: !workspace.isVerified },
    });

    await createNotification({
      userId: workspace.ownerId,
      type: 'VERIFICATION',
      title: updated.isVerified ? 'Workspace Verified' : 'Workspace Verification Removed',
      message: `${workspace.name} is now ${updated.isVerified ? 'verified' : 'unverified'}.`,
      link: '/dashboard',
    });

    await logAdminAction(
      req.user?.userId,
      updated.isVerified ? 'VERIFY_WORKSPACE' : 'UNVERIFY_WORKSPACE',
      'WORKSPACE',
      id,
      workspace.name
    );

    res.json({ workspace: updated });
  } catch {
    res.status(500).json({ error: 'Failed to verify workspace' });
  }
}

export async function listAllBookings(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const bookings = await prisma.booking.findMany({
      include: {
        user: { select: { fullName: true, email: true } },
        listing: { include: { workspace: { select: { name: true, city: true } } } },
        payment: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ bookings });
  } catch {
    res.status(500).json({ error: 'Failed to load bookings' });
  }
}

export async function listReviews(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const reviews = await prisma.review.findMany({
      include: {
        user: { select: { fullName: true, email: true } },
        workspace: { select: { name: true, city: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ reviews });
  } catch {
    res.status(500).json({ error: 'Failed to load reviews' });
  }
}

export async function deleteReview(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    await prisma.review.delete({ where: { id } });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete review' });
  }
}

export async function getAnalytics(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const [
      totalUsers,
      candidatesCount,
      companiesCount,
      providersCount,
      totalWorkspaces,
      totalBookings,
      totalInvitations,
      revenueSum,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'CANDIDATE' } }),
      prisma.company.count(),
      prisma.user.count({ where: { role: 'PROVIDER' } }),
      prisma.workspace.count(),
      prisma.booking.count(),
      prisma.interviewInvitation.count(),
      prisma.payment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
    ]);

    res.json({
      analytics: {
        totalUsers,
        candidatesCount,
        companiesCount,
        providersCount,
        totalWorkspaces,
        totalBookings,
        totalInvitations,
        totalRevenue: revenueSum._sum.amount || 0,
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to load analytics' });
  }
}

export async function listAuditLogs(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const logs = await prisma.adminAction.findMany({
      include: { admin: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ logs });
  } catch {
    res.status(500).json({ error: 'Failed to load audit logs' });
  }
}

export async function listReports(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const reports = await prisma.report.findMany({
      include: { reporter: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ reports });
  } catch {
    res.status(500).json({ error: 'Failed to load reports' });
  }
}

export async function resolveReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const status = req.body.status === 'DISMISSED' ? 'DISMISSED' : 'RESOLVED';
    const report = await prisma.report.update({
      where: { id },
      data: { status },
    });
    await logAdminAction(req.user?.userId, `REPORT_${status}`, 'REPORT', id, report.reason);
    res.json({ report });
  } catch {
    res.status(500).json({ error: 'Failed to update report' });
  }
}

export async function getSettings(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const settings = await prisma.platformSetting.upsert({
      where: { id: 'default' },
      create: { id: 'default', bookingFeePercent: 5, taxPercent: 0, supportEmail: 'support@workverse.io' },
      update: {},
    });
    res.json({ settings });
  } catch {
    res.status(500).json({ error: 'Failed to load settings' });
  }
}

export async function updateSettings(req: AuthRequest, res: Response): Promise<void> {
  try {
    const settings = await prisma.platformSetting.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...req.body },
      update: req.body,
    });
    await logAdminAction(req.user?.userId, 'UPDATE_SETTINGS', 'PLATFORM_SETTING', 'default');
    res.json({ settings });
  } catch {
    res.status(500).json({ error: 'Failed to update settings' });
  }
}
