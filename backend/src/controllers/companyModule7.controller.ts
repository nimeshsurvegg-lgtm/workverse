import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { logSecurityEvent } from '../utils/authSecurity';

async function resolveCompany(userId: string) {
  return prisma.companyMember.findFirst({
    where: { userId },
    include: {
      company: {
        include: {
          members: {
            include: { user: { select: { id: true, fullName: true, email: true, isActive: true } } },
            orderBy: { createdAt: 'asc' },
          },
          jobRoles: { orderBy: { createdAt: 'desc' } },
          workspaces: {
            include: { desks: true, floors: true, listings: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      },
      user: { select: { id: true, fullName: true, email: true } },
    },
  });
}

/* ============================================================
   SCREEN 44 — COMPANY DASHBOARD
   ============================================================ */
export async function getCompanyDashboard(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompany(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }

  const company = membership.company;
  const wsIds = company.workspaces.map((w) => w.id);

  const [invitations, shortlists, pipeline, bookings] = await Promise.all([
    prisma.interviewInvitation.findMany({
      where: { companyId: company.id },
      include: {
        candidate: { include: { user: { select: { fullName: true } } } },
        sender: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.shortlistedCandidate.count({ where: { companyId: company.id } }),
    prisma.hiringPipeline.count({ where: { companyId: company.id } }),
    wsIds.length
      ? prisma.booking.findMany({
          where: { listing: { workspaceId: { in: wsIds } } },
          include: { payment: true, user: { select: { fullName: true } } },
          orderBy: { bookingDate: 'desc' },
        })
      : [],
  ]);

  const totalDesks = company.workspaces.reduce((s, w) => s + w.desks.length, 0);
  const availableDesks = company.workspaces.reduce(
    (s, w) => s + w.desks.filter((d) => d.status === 'AVAILABLE').length,
    0
  );
  const paidRevenue = bookings
    .filter((b) => b.payment?.status === 'PAID')
    .reduce((s, b) => s + b.totalPrice, 0);
  const demoRevenue = bookings
    .filter((b) => b.payment?.status === 'DEMO')
    .reduce((s, b) => s + b.totalPrice, 0);

  res.json({
    company: {
      id: company.id,
      name: company.name,
      industry: company.industry,
      size: company.size,
      location: company.location,
      website: company.website,
      isVerified: company.isVerified,
      workspaceCredits: company.workspaceCredits,
      membersCount: company.members.length,
      officesCount: company.workspaces.length,
    },
    recruitment: {
      activeRoles: company.jobRoles.filter((r) => r.isActive).length,
      shortlisted: shortlists,
      invitationsSent: invitations.length,
      upcomingInterviews: invitations.filter((i) => ['ACCEPTED', 'SCHEDULED'].includes(i.status)).length,
      completedInterviews: invitations.filter((i) => i.status === 'COMPLETED').length,
      pipelineCount: pipeline,
    },
    deskshare: {
      officesCount: company.workspaces.length,
      publishedOffices: company.workspaces.filter((w) => w.isActive).length,
      totalDesks,
      availableDesks,
      activeBookings: bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN'].includes(b.status)).length,
      paidRevenue,
      demoRevenue,
    },
    recentHiring: invitations.slice(0, 5).map((i) => ({
      id: i.id,
      title: `${i.roleTitle} — ${i.candidate.user.fullName}`,
      subtitle: `By ${i.sender.fullName} · ${i.status.replace(/_/g, ' ')}`,
      at: i.updatedAt,
    })),
    upcomingInterviews: invitations
      .filter((i) => ['ACCEPTED', 'SCHEDULED'].includes(i.status))
      .slice(0, 4)
      .map((i) => ({
        id: i.id,
        candidateName: i.candidate.user.fullName,
        roleTitle: i.roleTitle,
        scheduledAt: i.scheduledAt,
        interviewType: i.interviewType,
      })),
  });
}

/* ============================================================
   SCREEN 45 — COMPANY PROFILE
   ============================================================ */
export async function getCompanyProfile(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompany(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const c = membership.company;
  const checks = [
    { label: 'Company name', done: Boolean(c.name) },
    { label: 'Industry', done: Boolean(c.industry) },
    { label: 'Description', done: Boolean(c.description && c.description.length >= 20) },
    { label: 'Headquarters', done: Boolean(c.location) },
    { label: 'Website URL', done: Boolean(c.website) },
    { label: 'Organisation verification', done: c.isVerified },
  ];
  const completionPct = Math.round((checks.filter((x) => x.done).length / checks.length) * 100);

  res.json({
    company: {
      id: c.id,
      name: c.name,
      slug: c.slug,
      industry: c.industry,
      size: c.size,
      website: c.website,
      description: c.description,
      location: c.location,
      isVerified: c.isVerified,
      workspaceCredits: c.workspaceCredits,
      jobRolesCount: c.jobRoles.length,
      officesCount: c.workspaces.length,
    },
    branches: c.workspaces.map((w) => ({
      id: w.id,
      name: w.name,
      address: w.address,
      city: w.city,
      isActive: w.isActive,
      isVerified: w.isVerified,
      desksCount: w.desks.length,
    })),
    completionPct,
    checks,
  });
}

export async function updateCompanyProfile(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompany(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const {
    name,
    legalName,
    registeredAddress,
    officialEmail,
    contactPhone,
    registrationRef,
    industry,
    size,
    website,
    description,
    location,
    changeReason,
  } = req.body;

  const existing = membership.company;
  const materialFields: Record<string, string | null | undefined> = {
    name: name !== undefined ? String(name).trim() : undefined,
    legalName: legalName !== undefined ? String(legalName).trim() : undefined,
    registeredAddress: registeredAddress !== undefined ? String(registeredAddress).trim() : undefined,
    officialEmail: officialEmail !== undefined ? String(officialEmail).trim() : undefined,
    contactPhone: contactPhone !== undefined ? String(contactPhone).trim() : undefined,
    registrationRef: registrationRef !== undefined ? String(registrationRef).trim() : undefined,
    website: website !== undefined ? (website ? String(website).trim() : '') : undefined,
    location: location !== undefined ? String(location).trim() : undefined,
  };

  const pendingChanges: Array<{ fieldName: string; oldValue: string | null; proposedValue: string }> = [];
  for (const [fieldName, proposed] of Object.entries(materialFields)) {
    if (!proposed) continue;
    const currentVal = (existing as Record<string, unknown>)[fieldName];
    const oldStr = currentVal === null || currentVal === undefined ? null : String(currentVal);
    if (proposed !== (oldStr ?? '') && proposed.length > 0) {
      pendingChanges.push({ fieldName, oldValue: oldStr, proposedValue: proposed });
    }
  }

  const createdChangeRequests = await prisma.$transaction(async (tx) => {
    const reqs = [];
    for (const ch of pendingChanges) {
      const cr = await tx.companyChangeRequest.create({
        data: {
          companyId: existing.id,
          submittedById: req.user!.userId,
          fieldName: ch.fieldName,
          oldValue: ch.oldValue,
          proposedValue: ch.proposedValue,
          reason: changeReason ? String(changeReason).trim() : 'Material company identity update',
          status: 'PENDING_ADMIN_APPROVAL',
        },
      });
      reqs.push(cr);
    }
    return reqs;
  });

  // Only low-risk operational fields update immediately; material identity fields wait for Admin approval
  const updated = await prisma.company.update({
    where: { id: membership.companyId },
    data: {
      ...(industry ? { industry: String(industry).trim() } : {}),
      ...(size ? { size: String(size).trim() } : {}),
      ...(description ? { description: String(description).trim() } : {}),
    },
  });

  await logSecurityEvent(req.user.userId, 'COMPANY_PROFILE_UPDATED', {
    companyId: updated.id,
    pendingChangeCount: createdChangeRequests.length,
  });

  res.json({
    company: updated,
    pendingChangeRequests: createdChangeRequests,
    message:
      createdChangeRequests.length > 0
        ? `Operational details saved. ${createdChangeRequests.length} material identity change(s) submitted for Admin approval; current approved values remain active until approved.`
        : 'Company profile updated.',
  });
}

/* ============================================================
   SCREEN 46 — TEAM & PERMISSIONS
   ============================================================ */
export async function getCompanyTeam(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompany(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  res.json({
    company: { id: membership.company.id, name: membership.company.name, isVerified: membership.company.isVerified },
    currentUserIsOwner: membership.isOwner,
    members: membership.company.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      fullName: m.user.fullName,
      email: m.user.email,
      title: m.title,
      isOwner: m.isOwner,
      isActive: m.user.isActive,
      joinedAt: m.createdAt,
    })),
  });
}

/* ============================================================
   SCREEN 47 — CORPORATE UNUSED SPACE MANAGEMENT
   ============================================================ */
export async function getCompanySpaces(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompany(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const spaces = membership.company.workspaces.map((w) => ({
    id: w.id,
    name: w.name,
    address: w.address,
    city: w.city,
    isActive: w.isActive,
    isVerified: w.isVerified,
    floorsCount: w.floors.length,
    totalDesks: w.desks.length,
    availableDesks: w.desks.filter((d) => d.status === 'AVAILABLE').length,
    bookedDesks: w.desks.filter((d) => ['BOOKED', 'OCCUPIED', 'RESERVED'].includes(d.status)).length,
    blockedDesks: w.desks.filter((d) => ['BLOCKED', 'MAINTENANCE'].includes(d.status)).length,
  }));

  res.json({
    company: {
      id: membership.company.id,
      name: membership.company.name,
      workspaceCredits: membership.company.workspaceCredits,
    },
    spaces,
  });
}

export async function toggleCompanySpaceMarketplace(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompany(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const wsId = String(req.params.workspaceId);
  const ws = await prisma.workspace.findFirst({
    where: { id: wsId, companyId: membership.companyId },
  });
  if (!ws) {
    res.status(404).json({ error: 'Workspace not found for this company.' });
    return;
  }
  const updated = await prisma.workspace.update({
    where: { id: wsId },
    data: { isActive: !ws.isActive },
    select: { id: true, isActive: true },
  });
  await logSecurityEvent(req.user.userId, updated.isActive ? 'COMPANY_SPACE_PUBLISHED' : 'COMPANY_SPACE_PAUSED', {
    workspaceId: wsId,
  });
  res.json({ space: updated });
}

/* ============================================================
   SCREEN 48 — COMPANY BUSINESS ANALYTICS
   ============================================================ */
export async function getCompanyAnalytics(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompany(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const c = membership.company;
  const wsIds = c.workspaces.map((w) => w.id);

  const [invitations, shortlists, pipeline, bookings] = await Promise.all([
    prisma.interviewInvitation.findMany({ where: { companyId: c.id } }),
    prisma.shortlistedCandidate.count({ where: { companyId: c.id } }),
    prisma.hiringPipeline.count({ where: { companyId: c.id } }),
    wsIds.length
      ? prisma.booking.findMany({
          where: { listing: { workspaceId: { in: wsIds } } },
          include: { payment: true, listing: { select: { workspaceId: true } } },
        })
      : [],
  ]);

  const paidRevenue = bookings.filter((b) => b.payment?.status === 'PAID').reduce((s, b) => s + b.totalPrice, 0);
  const demoRevenue = bookings.filter((b) => b.payment?.status === 'DEMO').reduce((s, b) => s + b.totalPrice, 0);

  res.json({
    recruitment: {
      shortlisted: shortlists,
      pipelineTotal: pipeline,
      invitationsSent: invitations.length,
      accepted: invitations.filter((i) => ['ACCEPTED', 'SCHEDULED', 'COMPLETED'].includes(i.status)).length,
      completed: invitations.filter((i) => i.status === 'COMPLETED').length,
    },
    workspace: {
      totalOffices: c.workspaces.length,
      totalDesks: c.workspaces.reduce((s, w) => s + w.desks.length, 0),
      totalBookings: bookings.length,
      paidRevenue,
      demoRevenue,
    },
    locations: c.workspaces.map((w) => {
      const wsBookings = bookings.filter((b) => b.listing.workspaceId === w.id);
      return {
        id: w.id,
        name: w.name,
        city: w.city,
        totalDesks: w.desks.length,
        bookingsCount: wsBookings.length,
        demoRevenue: wsBookings.filter((b) => b.payment?.status === 'DEMO').reduce((s, b) => s + b.totalPrice, 0),
        paidRevenue: wsBookings.filter((b) => b.payment?.status === 'PAID').reduce((s, b) => s + b.totalPrice, 0),
      };
    }),
  });
}
