import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notification.service';
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLE_PERMISSIONS,
  csvEscape,
  recordAuditEvent,
  roundInr,
  verifyAuditChainRecords,
} from '../utils/adminAudit';

function parseDateRange(req: AuthRequest): { from: Date; to: Date; prevFrom: Date; prevTo: Date; label: string } {
  const range = String(req.query.range || '30d');
  const now = new Date();
  const to = req.query.to ? new Date(String(req.query.to)) : now;
  const from = req.query.from ? new Date(String(req.query.from)) : new Date(to);

  if (!req.query.from) {
    switch (range) {
      case 'today':
        from.setHours(0, 0, 0, 0);
        break;
      case 'yesterday':
        from.setDate(from.getDate() - 1);
        from.setHours(0, 0, 0, 0);
        to.setDate(to.getDate() - 1);
        to.setHours(23, 59, 59, 999);
        break;
      case '7d':
        from.setDate(to.getDate() - 7);
        break;
      case '90d':
        from.setDate(to.getDate() - 90);
        break;
      case 'month':
        from.setDate(1);
        from.setHours(0, 0, 0, 0);
        break;
      case '30d':
      default:
        from.setDate(to.getDate() - 30);
        break;
    }
  }
  const durationMs = Math.max(to.getTime() - from.getTime(), 24 * 60 * 60 * 1000);
  const prevTo = new Date(from.getTime() - 1);
  const prevFrom = new Date(prevTo.getTime() - durationMs);
  return { from, to, prevFrom, prevTo, label: range };
}

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

// ============================================================
// RBAC INFO
// ============================================================
export async function getAdminContext(req: AuthRequest, res: Response): Promise<void> {
  res.json({
    adminRole: 'SUPER_ADMIN',
    permissions: ADMIN_PERMISSIONS,
    rolesCatalog: Object.keys(ADMIN_ROLE_PERMISSIONS),
    userId: req.user?.userId,
    timezone: 'Asia/Kolkata',
    currency: 'INR',
  });
}

// ============================================================
// SCREEN 53 — ADMIN DASHBOARD
// ============================================================
export async function getDashboardOverview(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { from, to, prevFrom, prevTo, label } = parseDateRange(req);

    const [totalUsers, usersInPeriod, usersPrevPeriod, activeCandidates, activeRecruiters] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: from, lte: to } } }),
      prisma.user.count({ where: { createdAt: { gte: prevFrom, lte: prevTo } } }),
      prisma.candidateProfile.count({ where: { openToWork: true, user: { isActive: true } } }),
      prisma.user.count({ where: { role: 'COMPANY', isActive: true } }),
    ]);

    const [verifiedCompanies, totalCompanies, verifiedProviders, publishedWorkspaces, pendingWorkspaces, pendingCompanies] = await Promise.all([
      prisma.company.count({ where: { isVerified: true } }),
      prisma.company.count(),
      prisma.user.count({ where: { role: 'PROVIDER', isVerified: true } }),
      prisma.workspace.count({ where: { isVerified: true, isActive: true } }),
      prisma.workspace.count({ where: { isVerified: false } }),
      prisma.company.count({ where: { isVerified: false } }),
    ]);

    const [totalBookings, bookingsInPeriod, bookingsPrevPeriod, completedBookings, cancelledBookings, openReports, openDisputes] = await Promise.all([
      prisma.booking.count(),
      prisma.booking.count({ where: { createdAt: { gte: from, lte: to } } }),
      prisma.booking.count({ where: { createdAt: { gte: prevFrom, lte: prevTo } } }),
      prisma.booking.count({ where: { status: { in: ['COMPLETED', 'CHECKED_OUT'] } } }),
      prisma.booking.count({ where: { status: { in: ['CANCELLED', 'REFUNDED'] } } }),
      prisma.report.count({ where: { status: 'OPEN' } }),
      prisma.dispute.count({ where: { status: { in: ['OPEN', 'PROVIDER_RESPONDED'] } } }),
    ]);

    const [paymentsAll, paymentsInPeriod, paymentsPrevPeriod, refundedBookings] = await Promise.all([
      prisma.payment.findMany({ select: { amount: true, status: true, provider: true, createdAt: true } }),
      prisma.payment.findMany({
        where: { createdAt: { gte: from, lte: to } },
        select: { amount: true, status: true, provider: true },
      }),
      prisma.payment.findMany({
        where: { createdAt: { gte: prevFrom, lte: prevTo } },
        select: { amount: true, status: true },
      }),
      prisma.booking.aggregate({
        where: { refundAmount: { gt: 0 } },
        _sum: { refundAmount: true },
        _count: { id: true },
      }),
    ]);

    const [invitationsTotal, invitationsScheduled, invitationsCompleted, shortlistsTotal, eventsTotal, eventRegsTotal, totalDesks] = await Promise.all([
      prisma.interviewInvitation.count(),
      prisma.interviewInvitation.count({ where: { status: { in: ['SCHEDULED', 'ACCEPTED'] } } }),
      prisma.interviewInvitation.count({ where: { status: 'COMPLETED' } }),
      prisma.shortlistedCandidate.count(),
      prisma.event.count(),
      prisma.eventRegistration.count(),
      prisma.desk.count(),
    ]);

    const settings = await prisma.platformSetting.upsert({
      where: { id: 'default' },
      create: { id: 'default', bookingFeePercent: 5, taxPercent: 0, supportEmail: 'support@workverse.io' },
      update: {},
    });

    // Separate GPV, genuinely collected (PAID), demo (DEMO), pending, and failed
    let grossPaymentVolume = 0;
    let collectedPayments = 0;
    let demoPaymentVolume = 0;
    let pendingPayments = 0;
    let failedPaymentsCount = 0;

    for (const p of paymentsAll) {
      if (p.status !== 'CANCELLED') grossPaymentVolume += p.amount;
      if (p.status === 'PAID') collectedPayments += p.amount;
      if (p.status === 'DEMO') demoPaymentVolume += p.amount;
      if (p.status === 'PENDING') pendingPayments += p.amount;
      if (p.status === 'FAILED') failedPaymentsCount += 1;
    }

    const periodGpv = paymentsInPeriod.reduce((s, p) => s + (p.status !== 'CANCELLED' ? p.amount : 0), 0);
    const prevGpv = paymentsPrevPeriod.reduce((s, p) => s + (p.status !== 'CANCELLED' ? p.amount : 0), 0);

    const feeRate = (settings.bookingFeePercent || 5) / 100;
    const platformRevenueCollected = roundInr(collectedPayments * feeRate);
    const platformRevenueDemoEstimate = roundInr(demoPaymentVolume * feeRate);
    const providerPayable = roundInr(Math.max(collectedPayments - platformRevenueCollected - (refundedBookings._sum.refundAmount || 0), 0));
    const totalRefunded = roundInr(refundedBookings._sum.refundAmount || 0);

    // Activity time-series (real DB records bucketed by date)
    const [recentUsers, recentBookings, recentRegs] = await Promise.all([
      prisma.user.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { createdAt: true } }),
      prisma.booking.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { createdAt: true } }),
      prisma.eventRegistration.findMany({ where: { createdAt: { gte: from, lte: to } }, select: { createdAt: true } }),
    ]);

    const bucketMap = new Map<string, { date: string; users: number; bookings: number; events: number }>();
    const toDayKey = (d: Date) => d.toISOString().slice(0, 10);
    for (const u of recentUsers) {
      const k = toDayKey(u.createdAt);
      const b = bucketMap.get(k) || { date: k, users: 0, bookings: 0, events: 0 };
      b.users += 1;
      bucketMap.set(k, b);
    }
    for (const bk of recentBookings) {
      const k = toDayKey(bk.createdAt);
      const b = bucketMap.get(k) || { date: k, users: 0, bookings: 0, events: 0 };
      b.bookings += 1;
      bucketMap.set(k, b);
    }
    for (const r of recentRegs) {
      const k = toDayKey(r.createdAt);
      const b = bucketMap.get(k) || { date: k, users: 0, bookings: 0, events: 0 };
      b.events += 1;
      bucketMap.set(k, b);
    }
    const activitySeries = Array.from(bucketMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Operational queues (real records)
    const pendingCompanyRows = await prisma.company.findMany({
      where: { isVerified: false },
      select: { id: true, name: true, location: true, createdAt: true, verificationStatus: true },
      take: 5,
    });
    const pendingWorkspaceRows = await prisma.workspace.findMany({
      where: { isVerified: false },
      select: { id: true, name: true, city: true, createdAt: true, verificationStatus: true },
      take: 5,
    });
    const openReportRows = await prisma.report.findMany({
      where: { status: 'OPEN' },
      select: { id: true, targetType: true, reason: true, createdAt: true },
      take: 5,
    });

    const queues = [
      ...pendingCompanyRows.map((c) => ({
        id: c.id,
        category: 'COMPANY_VERIFICATION',
        title: c.name,
        subtitle: c.location,
        status: c.verificationStatus || 'SUBMITTED',
        priority: 'HIGH',
        createdAt: c.createdAt,
        link: '/admin/organizations',
      })),
      ...pendingWorkspaceRows.map((w) => ({
        id: w.id,
        category: 'WORKSPACE_APPROVAL',
        title: w.name,
        subtitle: w.city,
        status: w.verificationStatus || 'SUBMITTED',
        priority: 'HIGH',
        createdAt: w.createdAt,
        link: '/admin/moderation',
      })),
      ...openReportRows.map((r) => ({
        id: r.id,
        category: 'REPORT',
        title: `${r.targetType} Report`,
        subtitle: r.reason,
        status: 'OPEN',
        priority: 'MEDIUM',
        createdAt: r.createdAt,
        link: '/admin/moderation',
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const alerts: Array<{ severity: 'INFO' | 'WARNING' | 'HIGH'; message: string; link: string }> = [];
    if (pendingCompanies + pendingWorkspaces > 0) {
      alerts.push({
        severity: 'WARNING',
        message: `${pendingCompanies + pendingWorkspaces} business or workspace verification(s) awaiting review.`,
        link: '/admin/organizations',
      });
    }
    if (openReports + openDisputes > 0) {
      alerts.push({
        severity: 'HIGH',
        message: `${openReports} open report(s) and ${openDisputes} booking dispute(s) require moderation.`,
        link: '/admin/moderation',
      });
    }
    if (failedPaymentsCount > 0) {
      alerts.push({
        severity: 'WARNING',
        message: `${failedPaymentsCount} failed payment attempt(s) flagged for finance review.`,
        link: '/admin/finance',
      });
    }
    if (demoPaymentVolume > 0) {
      alerts.push({
        severity: 'INFO',
        message: `₹${roundInr(demoPaymentVolume).toLocaleString('en-IN')} in DEMO mode transactions recorded (excluded from live collected revenue).`,
        link: '/admin/finance',
      });
    }

    const [
      pendingChangeRequestsCount,
      restrictedUsersCount,
    ] = await Promise.all([
      prisma.companyChangeRequest.count({ where: { status: 'PENDING_ADMIN_APPROVAL' } }),
      prisma.userRestriction.count({ where: { status: { in: ['ACTIVE', 'UNDER_APPEAL'] } } }),
    ]);

    res.json({
      range: label,
      from,
      to,
      timezone: 'Asia/Kolkata',
      refreshedAt: new Date().toISOString(),
      kpis: {
        totalUsers: { value: totalUsers, changePct: pctChange(usersInPeriod, usersPrevPeriod), description: 'All registered platform accounts.' },
        restrictedUsers: { value: restrictedUsersCount, changePct: null, description: 'Users with active restrictions or appeals.' },
        activeCandidates: { value: activeCandidates, changePct: null, description: 'Candidates with active account and open-to-work profile.' },
        activeRecruiters: { value: activeRecruiters, changePct: null, description: 'Active company/recruiter accounts.' },
        verifiedCompanies: { value: verifiedCompanies, changePct: null, description: `${verifiedCompanies} of ${totalCompanies} companies verified.` },
        verifiedProviders: { value: verifiedProviders, changePct: null, description: 'Verified workspace provider accounts.' },
        publishedWorkspaces: { value: publishedWorkspaces, changePct: null, description: 'Approved workspace listings live on DeskShare.' },
        totalBookings: { value: totalBookings, changePct: pctChange(bookingsInPeriod, bookingsPrevPeriod), description: 'Total DeskShare bookings created.' },
        completedBookings: { value: completedBookings, changePct: null, description: 'Bookings checked out or completed.' },
        grossPaymentVolume: { value: roundInr(grossPaymentVolume), changePct: pctChange(periodGpv, prevGpv), description: 'Gross value across all non-cancelled transactions (includes DEMO).' },
        platformRevenue: { value: platformRevenueCollected, changePct: null, description: `Live collected commission (${settings.bookingFeePercent}% of PAID transactions only).` },
        pendingVerifications: { value: pendingCompanies + pendingWorkspaces + pendingChangeRequestsCount, changePct: null, description: 'Companies, workspaces, and change requests awaiting approval.' },
        pendingChangeRequests: { value: pendingChangeRequestsCount, changePct: null, description: 'Material company identity updates awaiting Admin review.' },
        openComplaints: { value: openReports + openDisputes, changePct: null, description: 'Open reports and active booking disputes.' },
      },
      activitySeries,
      marketplaces: {
        recruitment: {
          candidateProfiles: activeCandidates,
          activeRecruiters,
          verifiedCompanies,
          shortlists: shortlistsTotal,
          interviewInvitations: invitationsTotal,
          confirmedInterviews: invitationsScheduled,
          completedInterviews: invitationsCompleted,
        },
        deskshare: {
          publishedWorkspaces,
          pendingWorkspaces,
          totalDesks,
          totalBookings,
          completedBookings,
          cancellationRate: totalBookings > 0 ? Math.round((cancelledBookings / totalBookings) * 100) : 0,
          grossBookingValue: roundInr(grossPaymentVolume),
        },
        ecosystem: {
          eventsTotal,
          eventRegistrations: eventRegsTotal,
        },
      },
      finance: {
        grossPaymentVolume: roundInr(grossPaymentVolume),
        collectedPayments: roundInr(collectedPayments),
        demoPaymentVolume: roundInr(demoPaymentVolume),
        pendingPayments: roundInr(pendingPayments),
        totalRefunded,
        refundCount: refundedBookings._count.id,
        platformCommissionLive: platformRevenueCollected,
        platformCommissionDemoEstimate: platformRevenueDemoEstimate,
        providerPayable,
        failedPaymentsCount,
        commissionPercent: settings.bookingFeePercent,
      },
      queues,
      queueCounts: {
        pendingCompanies,
        pendingWorkspaces,
        openReports,
        openDisputes,
      },
      alerts,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load admin dashboard overview' });
  }
}

// ============================================================
// SCREEN 54 — USER MANAGEMENT
// ============================================================
export async function listAdminUsers(req: AuthRequest, res: Response): Promise<void> {
  try {
    const q = String(req.query.q || '').trim();
    const role = String(req.query.role || '');
    const status = String(req.query.status || '');

    const where: Record<string, unknown> = {};
    if (q) {
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { id: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (role && role !== 'ALL') {
      if (role === 'SUSPENDED') where.isActive = false;
      else if (role === 'PENDING_VERIFICATION') where.isVerified = false;
      else where.role = role;
    }
    if (status === 'ACTIVE') where.isActive = true;
    if (status === 'SUSPENDED') where.isActive = false;

    const users = await prisma.user.findMany({
      where: where as object,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        isVerified: true,
        accountStatus: true,
        suspensionReason: true,
        suspendedUntil: true,
        mfaEnabled: true,
        deletionRequestedAt: true,
        createdAt: true,
        updatedAt: true,
        companyMemberships: {
          select: { title: true, isOwner: true, company: { select: { id: true, name: true, isVerified: true } } },
        },
        roleGrants: { select: { role: true, status: true } },
        _count: { select: { sessions: true, bookings: true, reportsFiled: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.json({ users });
  } catch {
    res.status(500).json({ error: 'Failed to load users' });
  }
}

export async function getAdminUserDetail(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        isVerified: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        mfaEnabled: true,
        activeContext: true,
        accountStatus: true,
        suspensionReason: true,
        suspendedUntil: true,
        deletionRequestedAt: true,
        createdAt: true,
        updatedAt: true,
        companyMemberships: {
          select: { id: true, title: true, isOwner: true, company: { select: { id: true, name: true, isVerified: true } } },
        },
        roleGrants: { select: { role: true, status: true, approvedAt: true } },
        sessions: {
          select: { id: true, deviceLabel: true, createdAt: true, lastActivityAt: true, expiresAt: true, revokedAt: true },
          orderBy: { lastActivityAt: 'desc' },
          take: 10,
        },
        securityEvents: {
          select: { id: true, eventType: true, metadata: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
          take: 15,
        },
      },
    });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const auditHistory = await prisma.auditEvent.findMany({
      where: { targetType: 'USER', targetId: id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    res.json({ user, auditHistory });
  } catch {
    res.status(500).json({ error: 'Failed to load user details' });
  }
}

export async function suspendAdminUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const reason = String(req.body.reason || '').trim();
    const category = String(req.body.category || 'POLICY_VIOLATION');
    const durationDays = req.body.durationDays ? Number(req.body.durationDays) : null;

    if (reason.length < 5) {
      res.status(400).json({ error: 'A suspension reason of at least 5 characters is required.' });
      return;
    }
    if (id === req.user?.userId) {
      res.status(400).json({ error: 'Administrators cannot suspend their own account.' });
      return;
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const suspendedUntil = durationDays && durationDays > 0 ? new Date(Date.now() + durationDays * 86400000) : null;
    const accountStatus = suspendedUntil ? 'TEMPORARILY_SUSPENDED' : 'PERMANENTLY_SUSPENDED';

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: false, accountStatus, suspensionReason: `${category}: ${reason}`, suspendedUntil },
      select: { id: true, isActive: true, accountStatus: true, suspensionReason: true, suspendedUntil: true },
    });

    await prisma.userSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });

    await createNotification({
      userId: id,
      type: 'SYSTEM',
      title: 'Account Suspended',
      message: `Your account has been suspended (${category}). Contact support if you wish to appeal.`,
      link: '/support',
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'SUSPEND_USER',
      targetType: 'USER',
      targetId: id,
      severity: 'HIGH',
      reason: `${category}: ${reason}`,
      metadata: { previousStatus: target.accountStatus, newStatus: accountStatus, durationDays },
    });

    res.json({ user: updated });
  } catch {
    res.status(500).json({ error: 'Failed to suspend user' });
  }
}

export async function reactivateAdminUser(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const reason = String(req.body.reason || 'Reviewed and cleared by administrator').trim();

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: true, accountStatus: 'ACTIVE', suspendedUntil: null },
      select: { id: true, isActive: true, accountStatus: true },
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'REACTIVATE_USER',
      targetType: 'USER',
      targetId: id,
      severity: 'INFO',
      reason,
      metadata: { previousStatus: target.accountStatus, newStatus: 'ACTIVE' },
    });

    res.json({ user: updated });
  } catch {
    res.status(500).json({ error: 'Failed to reactivate user' });
  }
}

export async function revokeUserSessions(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const sessionId = req.body.sessionId ? String(req.body.sessionId) : null;

    const result = await prisma.userSession.updateMany({
      where: sessionId ? { id: sessionId, userId: id, revokedAt: null } : { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: sessionId ? 'REVOKE_USER_SESSION' : 'REVOKE_ALL_USER_SESSIONS',
      targetType: 'USER',
      targetId: id,
      severity: 'WARNING',
      reason: req.body.reason || 'Security session revocation by administrator',
      metadata: { revokedCount: result.count, sessionId },
    });

    res.json({ revokedCount: result.count });
  } catch {
    res.status(500).json({ error: 'Failed to revoke sessions' });
  }
}

// ============================================================
// SCREEN 55 — COMPANIES & PROVIDERS VERIFICATION
// ============================================================
export async function listAdminBusinesses(req: AuthRequest, res: Response): Promise<void> {
  try {
    const [companies, workspaces] = await Promise.all([
      prisma.company.findMany({
        include: {
          members: {
            select: { title: true, isOwner: true, user: { select: { fullName: true, email: true } } },
            take: 3,
          },
          _count: { select: { members: true, invitations: true, workspaces: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.workspace.findMany({
        include: {
          owner: { select: { id: true, fullName: true, email: true, isVerified: true } },
          company: { select: { id: true, name: true, isVerified: true } },
          _count: { select: { desks: true, listings: true, reviews: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const statusFilter = String(req.query.status || '');
    const filteredCompanies = statusFilter
      ? companies.filter((c) => c.verificationStatus === statusFilter)
      : companies;
    const filteredWorkspaces = statusFilter
      ? workspaces.filter((w) => w.verificationStatus === statusFilter)
      : workspaces;

    res.json({ companies: filteredCompanies, workspaces: filteredWorkspaces });
  } catch {
    res.status(500).json({ error: 'Failed to load businesses' });
  }
}

export async function decideBusinessVerification(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const entityType = req.body.entityType === 'WORKSPACE' ? 'WORKSPACE' : 'COMPANY';
    const decision = String(req.body.decision || '').toUpperCase();
    const note = String(req.body.note || '').trim();

    const allowed = ['UNDER_REVIEW', 'ADDITIONAL_INFORMATION_REQUIRED', 'APPROVED', 'REJECTED', 'SUSPENDED', 'REVOKED'];
    if (!allowed.includes(decision)) {
      res.status(400).json({ error: 'Invalid verification decision' });
      return;
    }
    if (['REJECTED', 'ADDITIONAL_INFORMATION_REQUIRED', 'SUSPENDED', 'REVOKED'].includes(decision) && note.length < 5) {
      res.status(400).json({ error: 'A clear explanation is required for this decision.' });
      return;
    }

    const isVerified = decision === 'APPROVED';

    if (entityType === 'COMPANY') {
      const company = await prisma.company.findUnique({ where: { id }, include: { members: true } });
      if (!company) {
        res.status(404).json({ error: 'Company not found' });
        return;
      }
      const updated = await prisma.company.update({
        where: { id },
        data: {
          isVerified,
          verificationStatus: decision,
          verificationNotes: note || null,
          assignedReviewerId: req.user!.userId,
        },
      });
      for (const m of company.members) {
        await createNotification({
          userId: m.userId,
          type: 'VERIFICATION',
          title: `Company Verification: ${decision.replace(/_/g, ' ')}`,
          message: `${company.name}: ${note || `Status updated to ${decision}.`}`,
          link: '/company/profile',
        });
      }
      await recordAuditEvent({
        actorId: req.user!.userId,
        actorRole: req.user!.role,
        action: `COMPANY_VERIFICATION_${decision}`,
        targetType: 'COMPANY',
        targetId: id,
        severity: isVerified ? 'INFO' : 'WARNING',
        reason: note || `Set to ${decision}`,
        metadata: { previousStatus: company.verificationStatus, newStatus: decision, companyName: company.name },
      });
      res.json({ company: updated });
      return;
    }

    const workspace = await prisma.workspace.findUnique({ where: { id } });
    if (!workspace) {
      res.status(404).json({ error: 'Workspace not found' });
      return;
    }
    const updated = await prisma.workspace.update({
      where: { id },
      data: {
        isVerified,
        verificationStatus: decision,
        verificationNotes: note || null,
        assignedReviewerId: req.user!.userId,
      },
    });
    await createNotification({
      userId: workspace.ownerId,
      type: 'VERIFICATION',
      title: `Workspace Verification: ${decision.replace(/_/g, ' ')}`,
      message: `${workspace.name}: ${note || `Status updated to ${decision}.`}`,
      link: '/provider/listings',
    });
    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: `WORKSPACE_VERIFICATION_${decision}`,
      targetType: 'WORKSPACE',
      targetId: id,
      severity: isVerified ? 'INFO' : 'WARNING',
      reason: note || `Set to ${decision}`,
      metadata: { previousStatus: workspace.verificationStatus, newStatus: decision, workspaceName: workspace.name },
    });
    res.json({ workspace: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update verification decision' });
  }
}

// ============================================================
// SCREEN 56 — MARKETPLACE MODERATION
// ============================================================
export async function getModerationOverview(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const [reports, disputes, reviews, workspaces, events, cases] = await Promise.all([
      prisma.report.findMany({
        include: { reporter: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.dispute.findMany({
        include: {
          booking: { select: { id: true, bookingRef: true, totalPrice: true, status: true } },
          raisedBy: { select: { fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.review.findMany({
        include: {
          user: { select: { fullName: true } },
          workspace: { select: { name: true, city: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.workspace.findMany({
        include: {
          owner: { select: { fullName: true, isVerified: true } },
          _count: { select: { desks: true, listings: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.event.findMany({
        include: {
          organizer: { select: { fullName: true } },
          _count: { select: { registrations: true } },
        },
        orderBy: { eventDate: 'desc' },
        take: 30,
      }),
      prisma.adminCase.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);

    res.json({ reports, disputes, reviews, workspaces, events, cases });
  } catch {
    res.status(500).json({ error: 'Failed to load moderation queue' });
  }
}

export async function moderateReview(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const status = String(req.body.moderationStatus || 'HIDDEN').toUpperCase();
    const reason = String(req.body.reason || 'Policy moderation review').trim();
    if (!['VISIBLE', 'HIDDEN', 'REMOVED'].includes(status)) {
      res.status(400).json({ error: 'Invalid moderation status' });
      return;
    }

    const updated = await prisma.review.update({
      where: { id },
      data: { moderationStatus: status, isFlagged: status !== 'VISIBLE' },
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: `REVIEW_${status}`,
      targetType: 'REVIEW',
      targetId: id,
      sourceModule: 'MODERATION',
      reason,
      metadata: { moderationStatus: status },
    });

    res.json({ review: updated });
  } catch {
    res.status(500).json({ error: 'Failed to moderate review' });
  }
}

export async function resolveDisputeAdmin(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const status = String(req.body.status || 'RESOLVED').toUpperCase();
    const resolution = String(req.body.resolution || '').trim();
    if (resolution.length < 5) {
      res.status(400).json({ error: 'A resolution note is required.' });
      return;
    }

    const updated = await prisma.dispute.update({
      where: { id },
      data: { status, resolution },
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: `DISPUTE_${status}`,
      targetType: 'DISPUTE',
      targetId: id,
      sourceModule: 'MODERATION',
      reason: resolution,
    });

    res.json({ dispute: updated });
  } catch {
    res.status(500).json({ error: 'Failed to resolve dispute' });
  }
}

// ============================================================
// SCREEN 57 — FINANCIAL & BOOKING MANAGEMENT
// ============================================================
export async function getAdminFinanceOverview(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const [settings, payments, bookings, approvals] = await Promise.all([
      prisma.platformSetting.upsert({
        where: { id: 'default' },
        create: { id: 'default', bookingFeePercent: 5, taxPercent: 0, supportEmail: 'support@workverse.io' },
        update: {},
      }),
      prisma.payment.findMany({
        include: {
          user: { select: { fullName: true, email: true } },
          booking: {
            select: {
              id: true,
              bookingRef: true,
              bookingDate: true,
              status: true,
              totalPrice: true,
              platformFee: true,
              taxAmount: true,
              refundStatus: true,
              refundAmount: true,
              lateFeeAmount: true,
              listing: { select: { workspace: { select: { id: true, name: true, city: true, owner: { select: { fullName: true } } } } } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.booking.findMany({
        include: {
          payment: true,
          user: { select: { fullName: true } },
          listing: { select: { workspace: { select: { name: true, city: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.adminActionApproval.findMany({
        where: { actionType: { in: ['REFUND_APPROVE', 'PAYOUT_APPROVE'] } },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
    ]);

    const feeRate = (settings.bookingFeePercent || 5) / 100;
    let grossVolume = 0;
    let collectedLive = 0;
    let demoVolume = 0;
    let pendingAmount = 0;
    let failedCount = 0;
    let refundedTotal = 0;

    for (const p of payments) {
      if (p.status !== 'CANCELLED') grossVolume += p.amount;
      if (p.status === 'PAID') collectedLive += p.amount;
      if (p.status === 'DEMO') demoVolume += p.amount;
      if (p.status === 'PENDING') pendingAmount += p.amount;
      if (p.status === 'FAILED') failedCount += 1;
      if (p.booking.refundAmount > 0) refundedTotal += p.booking.refundAmount;
    }

    // Reconciliation discrepancies (real checks!)
    const reconciliationIssues: Array<{
      reference: string;
      issueType: string;
      expected: number;
      recorded: number;
      difference: number;
      note: string;
    }> = [];

    for (const bk of bookings) {
      if (['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(bk.status) && !bk.payment) {
        reconciliationIssues.push({
          reference: bk.bookingRef || bk.id.slice(0, 8),
          issueType: 'BOOKING_WITHOUT_PAYMENT',
          expected: bk.totalPrice,
          recorded: 0,
          difference: roundInr(bk.totalPrice),
          note: 'Active booking has no linked payment record.',
        });
      } else if (bk.payment && Math.abs(bk.payment.amount - bk.totalPrice) > 0.01) {
        reconciliationIssues.push({
          reference: bk.bookingRef || bk.id.slice(0, 8),
          issueType: 'AMOUNT_MISMATCH',
          expected: bk.totalPrice,
          recorded: bk.payment.amount,
          difference: roundInr(bk.totalPrice - bk.payment.amount),
          note: 'Recorded payment amount differs from booking total.',
        });
      }
      if (bk.payment?.status === 'DEMO') {
        reconciliationIssues.push({
          reference: bk.bookingRef || bk.id.slice(0, 8),
          issueType: 'DEMO_TRANSACTION',
          expected: bk.totalPrice,
          recorded: bk.payment.amount,
          difference: 0,
          note: 'DEMO_CARD mode transaction — not a live gateway settlement.',
        });
      }
    }

    const providerSummaryMap = new Map<string, { workspace: string; city: string; bookings: number; gross: number; commission: number; payable: number }>();
    for (const p of payments) {
      if (p.status === 'CANCELLED' || p.status === 'FAILED') continue;
      const ws = p.booking.listing.workspace;
      const key = ws.id;
      const cur = providerSummaryMap.get(key) || {
        workspace: ws.name,
        city: ws.city,
        bookings: 0,
        gross: 0,
        commission: 0,
        payable: 0,
      };
      cur.bookings += 1;
      cur.gross = roundInr(cur.gross + p.amount);
      const comm = roundInr(p.amount * feeRate);
      cur.commission = roundInr(cur.commission + comm);
      cur.payable = roundInr(cur.payable + Math.max(p.amount - comm - (p.booking.refundAmount || 0), 0));
      providerSummaryMap.set(key, cur);
    }

    res.json({
      summary: {
        grossVolume: roundInr(grossVolume),
        collectedLive: roundInr(collectedLive),
        demoVolume: roundInr(demoVolume),
        pendingAmount: roundInr(pendingAmount),
        failedCount,
        refundedTotal: roundInr(refundedTotal),
        platformCommissionLive: roundInr(collectedLive * feeRate),
        platformCommissionDemo: roundInr(demoVolume * feeRate),
        providerPayableLive: roundInr(Math.max(collectedLive * (1 - feeRate) - refundedTotal, 0)),
        commissionPercent: settings.bookingFeePercent,
        currency: 'INR',
      },
      transactions: payments.map((p) => ({
        id: p.id,
        bookingId: p.bookingId,
        bookingRef: p.booking.bookingRef || p.bookingId.slice(0, 8),
        customer: p.user.fullName,
        workspace: p.booking.listing.workspace.name,
        city: p.booking.listing.workspace.city,
        amount: p.amount,
        currency: p.currency,
        commission: roundInr(p.amount * feeRate),
        providerAmount: roundInr(p.amount * (1 - feeRate)),
        provider: p.provider,
        providerRef: p.providerRef,
        status: p.status,
        bookingStatus: p.booking.status,
        refundStatus: p.booking.refundStatus,
        refundAmount: p.booking.refundAmount,
        lateFeeAmount: p.booking.lateFeeAmount,
        createdAt: p.createdAt,
      })),
      bookings: bookings.map((b) => ({
        id: b.id,
        bookingRef: b.bookingRef || b.id.slice(0, 8),
        customer: b.user.fullName,
        workspace: b.listing.workspace.name,
        city: b.listing.workspace.city,
        bookingDate: b.bookingDate,
        totalPrice: b.totalPrice,
        platformFee: b.platformFee,
        taxAmount: b.taxAmount,
        refundAmount: b.refundAmount,
        lateFeeAmount: b.lateFeeAmount,
        status: b.status,
        paymentStatus: b.payment?.status || 'UNPAID',
        paymentProvider: b.payment?.provider || 'NONE',
      })),
      payouts: Array.from(providerSummaryMap.values()),
      reconciliationIssues,
      approvals,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load financial overview' });
  }
}

export async function requestFinanceApproval(req: AuthRequest, res: Response): Promise<void> {
  try {
    const actionType = req.body.actionType === 'PAYOUT_APPROVE' ? 'PAYOUT_APPROVE' : 'REFUND_APPROVE';
    const targetType = String(req.body.targetType || 'PAYMENT');
    const targetId = String(req.body.targetId || '');
    const reason = String(req.body.reason || '').trim();
    if (!targetId || reason.length < 5) {
      res.status(400).json({ error: 'Target ID and reason are required.' });
      return;
    }

    const approval = await prisma.adminActionApproval.create({
      data: { actionType, targetType, targetId, requestedBy: req.user!.userId, reason, status: 'PENDING' },
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: `${actionType}_REQUESTED`,
      targetType,
      targetId,
      sourceModule: 'FINANCE',
      severity: 'WARNING',
      reason,
    });

    res.status(201).json({ approval });
  } catch {
    res.status(500).json({ error: 'Failed to create approval request' });
  }
}

// ============================================================
// SCREEN 58 — REPORTS & TAMPER-EVIDENT AUDIT LOGS
// ============================================================
export async function getAuditEvents(req: AuthRequest, res: Response): Promise<void> {
  try {
    const q = String(req.query.q || '').trim();
    const targetType = String(req.query.targetType || '');
    const severity = String(req.query.severity || '');

    const where: Record<string, unknown> = {};
    if (q) {
      where.OR = [
        { action: { contains: q, mode: 'insensitive' } },
        { reason: { contains: q, mode: 'insensitive' } },
        { targetId: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (targetType && targetType !== 'ALL') where.targetType = targetType;
    if (severity && severity !== 'ALL') where.severity = severity;

    const [events, legacyLogs, totalCount, highSeverityCount, exportHistory] = await Promise.all([
      prisma.auditEvent.findMany({ where: where as object, orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.adminAction.findMany({
        include: { admin: { select: { fullName: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.auditEvent.count(),
      prisma.auditEvent.count({ where: { severity: { in: ['HIGH', 'CRITICAL'] } } }),
      prisma.reportExport.findMany({ orderBy: { createdAt: 'desc' }, take: 15 }),
    ]);

    res.json({
      events,
      legacyLogs,
      summary: { totalEvents: totalCount, highSeverityCount, legacyLogCount: legacyLogs.length },
      exportHistory,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load audit events' });
  }
}

export async function verifyAuditChain(req: AuthRequest, res: Response): Promise<void> {
  try {
    const records = await prisma.auditEvent.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
    const verification = verifyAuditChainRecords(records);

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'AUDIT_CHAIN_VERIFIED',
      targetType: 'AUDIT_CHAIN',
      targetId: 'global',
      sourceModule: 'AUDIT',
      severity: verification.valid ? 'INFO' : 'CRITICAL',
      reason: verification.valid
        ? `Verified ${verification.checkedCount} chained events with zero hash mismatches.`
        : `Tampering or chain break detected at event ${verification.brokenAtId}.`,
    });

    res.json({ verification, note: 'Hash chain verifies database integrity from GENESIS; external immutable anchoring is recommended for production compliance.' });
  } catch {
    res.status(500).json({ error: 'Failed to verify audit chain' });
  }
}

export async function exportAdminReport(req: AuthRequest, res: Response): Promise<void> {
  try {
    const reportType = String(req.params.type || 'audit').toLowerCase();
    let header = '';
    let rows: string[] = [];

    if (reportType === 'users') {
      const users = await prisma.user.findMany({
        select: { id: true, fullName: true, role: true, isActive: true, isVerified: true, accountStatus: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 500,
      });
      header = 'id,fullName,role,isActive,isVerified,accountStatus,createdAt';
      rows = users.map((u) => [u.id, u.fullName, u.role, u.isActive, u.isVerified, u.accountStatus, u.createdAt.toISOString()].map(csvEscape).join(','));
    } else if (reportType === 'finance') {
      const payments = await prisma.payment.findMany({
        select: { id: true, bookingId: true, amount: true, currency: true, provider: true, status: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 500,
      });
      header = 'id,bookingId,amount,currency,provider,status,createdAt';
      rows = payments.map((p) => [p.id, p.bookingId, p.amount, p.currency, p.provider, p.status, p.createdAt.toISOString()].map(csvEscape).join(','));
    } else {
      const events = await prisma.auditEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 500 });
      header = 'id,actorId,actorRole,action,targetType,targetId,result,severity,reason,eventHash,createdAt';
      rows = events.map((e) =>
        [e.id, e.actorId, e.actorRole, e.action, e.targetType, e.targetId, e.result, e.severity, e.reason || '', e.eventHash, e.createdAt.toISOString()].map(csvEscape).join(',')
      );
    }

    await prisma.reportExport.create({
      data: {
        requestedBy: req.user!.userId,
        reportType: reportType.toUpperCase(),
        format: 'CSV',
        rowCount: rows.length,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'EXPORT_REPORT',
      targetType: 'REPORT_EXPORT',
      targetId: reportType.toUpperCase(),
      sourceModule: 'AUDIT',
      reason: `Exported ${rows.length} rows as CSV`,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="workverse-${reportType}-report.csv"`);
    res.send([header, ...rows].join('\n'));
  } catch {
    res.status(500).json({ error: 'Failed to export report' });
  }
}

// ============================================================
// COMPANY CHANGE REQUESTS & CAPABILITY-SPECIFIC APPROVALS
// ============================================================
const ALLOWED_MATERIAL_COMPANY_FIELDS = new Set([
  'name',
  'legalName',
  'registeredAddress',
  'officialEmail',
  'contactPhone',
  'registrationRef',
  'website',
  'location',
]);

export async function listCompanyChangeRequests(req: AuthRequest, res: Response): Promise<void> {
  try {
    const status = String(req.query.status || '').trim();
    const where = status ? { status } : {};
    const requests = await prisma.companyChangeRequest.findMany({
      where,
      include: {
        company: { select: { id: true, name: true, location: true, verificationStatus: true, recruitmentStatus: true, providerStatus: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ requests });
  } catch {
    res.status(500).json({ error: 'Failed to load company change requests' });
  }
}

export async function decideCompanyChangeRequest(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { decision, decisionNote } = req.body as { decision: 'APPROVE' | 'REJECT' | 'INFO_REQUIRED'; decisionNote?: string };
    if (!['APPROVE', 'REJECT', 'INFO_REQUIRED'].includes(decision)) {
      res.status(400).json({ error: 'Invalid decision. Use APPROVE, REJECT, or INFO_REQUIRED.' });
      return;
    }
    if ((decision === 'REJECT' || decision === 'INFO_REQUIRED') && (!decisionNote || !decisionNote.trim())) {
      res.status(400).json({ error: 'A clear decision reason is required when rejecting or requesting more info.' });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const cr = await tx.companyChangeRequest.findUnique({ where: { id } });
      if (!cr) return null;

      const newStatus = decision === 'APPROVE' ? 'APPROVED' : decision === 'REJECT' ? 'REJECTED' : 'INFO_REQUIRED';
      const updatedCr = await tx.companyChangeRequest.update({
        where: { id },
        data: {
          status: newStatus,
          reviewerId: req.user!.userId,
          decisionNote: decisionNote?.trim() || null,
          reviewedAt: new Date(),
        },
      });

      if (decision === 'APPROVE' && ALLOWED_MATERIAL_COMPANY_FIELDS.has(cr.fieldName)) {
        await tx.company.update({
          where: { id: cr.companyId },
          data: { [cr.fieldName]: cr.proposedValue },
        });
      }

      return updatedCr;
    });

    if (!result) {
      res.status(404).json({ error: 'Change request not found' });
      return;
    }

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: `COMPANY_CHANGE_${decision}`,
      targetType: 'COMPANY_CHANGE_REQUEST',
      targetId: result.id,
      sourceModule: 'VERIFICATION',
      reason: decisionNote || `${result.fieldName}: ${result.oldValue ?? '(empty)'} -> ${result.proposedValue}`,
    });

    // Notify company owner(s)
    const owners = await prisma.companyMember.findMany({ where: { companyId: result.companyId, isOwner: true }, select: { userId: true } });
    for (const o of owners) {
      await createNotification({
        userId: o.userId,
        type: 'VERIFICATION',
        title: `Company Change ${decision === 'APPROVE' ? 'Approved' : decision === 'REJECT' ? 'Rejected' : 'Needs Info'}`,
        message: `Field "${result.fieldName}" update was ${result.status.replace(/_/g, ' ')}.${decisionNote ? ` Note: ${decisionNote}` : ''}`,
        link: '/company/profile',
      }).catch(() => {});
    }

    res.json({ request: result });
  } catch {
    res.status(500).json({ error: 'Failed to decide change request' });
  }
}

export async function decideCompanyCapability(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { capability, decision, note } = req.body as {
      capability: 'RECRUITMENT' | 'WORKSPACE_PROVIDER' | 'BOTH';
      decision: 'APPROVE' | 'REJECT' | 'INFO_REQUIRED' | 'SUSPEND';
      note?: string;
    };
    if (!['RECRUITMENT', 'WORKSPACE_PROVIDER', 'BOTH'].includes(capability)) {
      res.status(400).json({ error: 'Invalid capability' });
      return;
    }
    if (!['APPROVE', 'REJECT', 'INFO_REQUIRED', 'SUSPEND'].includes(decision)) {
      res.status(400).json({ error: 'Invalid decision' });
      return;
    }
    if (decision !== 'APPROVE' && (!note || !note.trim())) {
      res.status(400).json({ error: 'Reason note is required for non-approval decisions.' });
      return;
    }

    const mappedStatus =
      decision === 'APPROVE' ? 'APPROVED' : decision === 'REJECT' ? 'REJECTED' : decision === 'SUSPEND' ? 'SUSPENDED' : 'INFORMATION_REQUIRED';

    const updateData: Record<string, unknown> = {
      verificationNotes: note?.trim() || undefined,
      assignedReviewerId: req.user!.userId,
    };
    if (capability === 'RECRUITMENT' || capability === 'BOTH') {
      updateData.recruitmentStatus = mappedStatus;
    }
    if (capability === 'WORKSPACE_PROVIDER' || capability === 'BOTH') {
      updateData.providerStatus = mappedStatus;
    }
    if (decision === 'APPROVE') {
      updateData.isVerified = true;
      updateData.verificationStatus = 'APPROVED';
    } else if (decision === 'SUSPEND') {
      updateData.isVerified = false;
      updateData.verificationStatus = 'SUSPENDED';
    } else if (decision === 'REJECT') {
      updateData.verificationStatus = 'REJECTED';
    } else {
      updateData.verificationStatus = 'ADDITIONAL_INFORMATION_REQUIRED';
    }

    const company = await prisma.company.update({ where: { id }, data: updateData });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: `COMPANY_CAPABILITY_${decision}`,
      targetType: 'COMPANY',
      targetId: company.id,
      sourceModule: 'VERIFICATION',
      reason: `Capability=${capability}. ${note || ''}`.trim(),
    });

    const owners = await prisma.companyMember.findMany({ where: { companyId: company.id, isOwner: true }, select: { userId: true } });
    for (const o of owners) {
      await createNotification({
        userId: o.userId,
        type: 'VERIFICATION',
        title: `${capability.replace(/_/g, ' ')} ${mappedStatus.replace(/_/g, ' ')}`,
        message: `${company.name}: ${note || `Decision updated to ${mappedStatus}.`}`,
        link: '/company/profile',
      }).catch(() => {});
    }

    res.json({ company });
  } catch {
    res.status(500).json({ error: 'Failed to update company capability status' });
  }
}

// ============================================================
// GRANULAR USER RESTRICTIONS (MODULE 5)
// ============================================================
export async function listUserRestrictions(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = String(req.query.userId || '').trim();
    const status = String(req.query.status || '').trim();
    const restrictions = await prisma.userRestriction.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true, accountStatus: true } },
        admin: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ restrictions });
  } catch {
    res.status(500).json({ error: 'Failed to load user restrictions' });
  }
}

export async function createUserRestriction(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = String(req.params.id);
    const { scope, restrictionType, reasonCategory, explanation, evidenceRef, endsAt } = req.body as {
      scope: 'GLOBAL' | 'BOOKING' | 'RECRUITMENT' | 'PROVIDER' | 'MESSAGING';
      restrictionType: 'WARNING' | 'CAPABILITY_RESTRICT' | 'TEMP_SUSPEND' | 'PERM_DEACTIVATE';
      reasonCategory: string;
      explanation: string;
      evidenceRef?: string;
      endsAt?: string | null;
    };

    if (!reasonCategory?.trim() || !explanation?.trim()) {
      res.status(400).json({ error: 'Reason category and explanation are required.' });
      return;
    }

    const restriction = await prisma.$transaction(async (tx) => {
      const created = await tx.userRestriction.create({
        data: {
          userId,
          adminId: req.user!.userId,
          scope: scope || 'GLOBAL',
          restrictionType: restrictionType || 'CAPABILITY_RESTRICT',
          reasonCategory: reasonCategory.trim(),
          explanation: explanation.trim(),
          evidenceRef: evidenceRef?.trim() || null,
          endsAt: endsAt ? new Date(endsAt) : null,
          status: 'ACTIVE',
        },
      });

      if (restrictionType === 'TEMP_SUSPEND' || restrictionType === 'PERM_DEACTIVATE') {
        await tx.user.update({
          where: { id: userId },
          data: {
            isActive: false,
            accountStatus: restrictionType === 'PERM_DEACTIVATE' ? 'PERMANENTLY_SUSPENDED' : 'TEMPORARILY_SUSPENDED',
            suspendedUntil: endsAt ? new Date(endsAt) : null,
            suspensionReason: explanation.trim(),
          },
        });
        await tx.userSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      return created;
    });

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: `USER_RESTRICTION_${restriction.restrictionType}`,
      targetType: 'USER',
      targetId: userId,
      sourceModule: 'USER_GOVERNANCE',
      severity: restriction.restrictionType === 'WARNING' ? 'INFO' : 'WARNING',
      reason: `[${restriction.scope}] ${restriction.reasonCategory}: ${restriction.explanation}`,
    });

    await createNotification({
      userId,
      type: 'SYSTEM',
      title: `Account Restriction Notice (${restriction.scope})`,
      message: `${restriction.reasonCategory}: ${restriction.explanation}`,
      link: '/settings/account',
    }).catch(() => {});

    res.status(201).json({ restriction });
  } catch {
    res.status(500).json({ error: 'Failed to apply user restriction' });
  }
}

export async function restoreUserRestriction(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { note } = req.body as { note?: string };

    const updated = await prisma.$transaction(async (tx) => {
      const r = await tx.userRestriction.findUnique({ where: { id } });
      if (!r) return null;
      const lifted = await tx.userRestriction.update({
        where: { id },
        data: { status: 'RESTORED', resolvedById: req.user!.userId, resolvedAt: new Date() },
      });
      if (r.restrictionType === 'TEMP_SUSPEND' || r.restrictionType === 'PERM_DEACTIVATE') {
        const remaining = await tx.userRestriction.count({
          where: {
            userId: r.userId,
            id: { not: id },
            status: 'ACTIVE',
            restrictionType: { in: ['TEMP_SUSPEND', 'PERM_DEACTIVATE'] },
          },
        });
        if (remaining === 0) {
          await tx.user.update({
            where: { id: r.userId },
            data: { isActive: true, accountStatus: 'ACTIVE', suspendedUntil: null, suspensionReason: null },
          });
        }
      }
      return lifted;
    });

    if (!updated) {
      res.status(404).json({ error: 'Restriction not found' });
      return;
    }

    await recordAuditEvent({
      actorId: req.user!.userId,
      actorRole: req.user!.role,
      action: 'USER_RESTRICTION_RESTORED',
      targetType: 'USER',
      targetId: updated.userId,
      sourceModule: 'USER_GOVERNANCE',
      reason: note || `Restriction ${id} lifted`,
    });

    res.json({ restriction: updated });
  } catch {
    res.status(500).json({ error: 'Failed to restore restriction' });
  }
}
