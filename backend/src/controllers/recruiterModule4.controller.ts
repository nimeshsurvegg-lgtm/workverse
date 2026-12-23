import { Response } from 'express';
import { PipelineStage, Prisma, ProfileVisibility } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notification.service';
import { canViewCandidateProfile, computeCandidateMatch } from '../utils/matching';
import { logSecurityEvent } from '../utils/authSecurity';

async function resolveCompanyMembership(userId: string) {
  return prisma.companyMember.findFirst({
    where: { userId },
    include: {
      company: true,
      user: { select: { id: true, fullName: true, email: true, role: true } },
    },
  });
}

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  // Mitigate CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/* ============================================================
   SCREEN 18 — RECRUITER DASHBOARD
   ============================================================ */
export async function getRecruiterDashboard(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }

  const companyId = membership.companyId;
  const rangeDays = [1, 7, 30, 90].includes(Number(req.query.range)) ? Number(req.query.range) : 30;
  const since = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000);

  const [roles, invitations, shortlists, pipeline, viewsCount, savedSearches] = await Promise.all([
    prisma.jobRole.findMany({ where: { companyId }, orderBy: { createdAt: 'desc' } }),
    prisma.interviewInvitation.findMany({
      where: { companyId },
      include: {
        candidate: { include: { user: { select: { id: true, fullName: true } } } },
        sender: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.shortlistedCandidate.findMany({
      where: { companyId },
      include: { candidate: { include: { user: { select: { fullName: true } } } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.hiringPipeline.findMany({ where: { companyId }, orderBy: { updatedAt: 'desc' } }),
    prisma.candidateProfileView.count({ where: { companyId, createdAt: { gte: since } } }),
    prisma.recruiterSavedSearch.count({ where: { companyId } }),
  ]);

  const periodInvites = invitations.filter((i) => i.createdAt >= since);
  const upcomingInterviews = invitations.filter((i) =>
    ['ACCEPTED', 'SCHEDULED'].includes(i.status)
  );
  const rescheduleRequests = invitations.filter((i) => i.status === 'RESCHEDULE_REQUESTED');
  const pendingInvites = invitations.filter((i) => i.status === 'PENDING');
  const completedInterviews = invitations.filter((i) => i.status === 'COMPLETED');

  const pendingActions = [
    ...rescheduleRequests.map((i) => ({
      id: `resch-${i.id}`,
      type: 'RESCHEDULE',
      title: `Reschedule request from ${i.candidate.user.fullName}`,
      subtitle: i.roleTitle,
      link: '/recruiter/interviews',
    })),
    ...pendingInvites.slice(0, 3).map((i) => ({
      id: `pend-${i.id}`,
      type: 'FOLLOW_UP',
      title: `Awaiting response: ${i.candidate.user.fullName}`,
      subtitle: `${i.roleTitle} · sent ${new Date(i.createdAt).toLocaleDateString('en-IN')}`,
      link: '/recruiter/interviews',
    })),
  ];

  res.json({
    company: {
      id: membership.company.id,
      name: membership.company.name,
      location: membership.company.location,
      industry: membership.company.industry,
      isVerified: membership.company.isVerified,
    },
    recruiter: {
      fullName: membership.user.fullName,
      title: membership.title,
      isOwner: membership.isOwner,
    },
    rangeDays,
    metrics: {
      activeRoles: roles.filter((r) => r.isActive).length,
      candidatesViewed: viewsCount,
      shortlisted: shortlists.length,
      invitationsSent: periodInvites.length,
      totalInvitations: invitations.length,
      pendingResponses: pendingInvites.length,
      upcomingInterviews: upcomingInterviews.length,
      completedInterviews: completedInterviews.length,
      savedSearches,
    },
    campaigns: roles.map((r) => ({
      id: r.id,
      title: r.title,
      department: r.department,
      location: r.location,
      workMode: r.workMode,
      isActive: r.isActive,
      createdAt: r.createdAt,
      invitationsCount: invitations.filter((i) => i.jobRoleId === r.id).length,
    })),
    invitationBreakdown: {
      pending: pendingInvites.length,
      accepted: invitations.filter((i) => i.status === 'ACCEPTED' || i.status === 'SCHEDULED').length,
      declined: invitations.filter((i) => i.status === 'REJECTED').length,
      reschedule: rescheduleRequests.length,
      completed: completedInterviews.length,
      cancelled: invitations.filter((i) => i.status === 'CANCELLED').length,
    },
    upcomingInterviews: upcomingInterviews.slice(0, 5).map((i) => ({
      id: i.id,
      candidateName: i.candidate.user.fullName,
      roleTitle: i.roleTitle,
      interviewType: i.interviewType,
      scheduledAt: i.scheduledAt,
      status: i.status,
      senderName: i.sender.fullName,
    })),
    teamActivity: invitations.slice(0, 6).map((i) => ({
      id: i.id,
      title: `${i.sender.fullName} invited ${i.candidate.user.fullName}`,
      subtitle: `${i.roleTitle} · ${i.status.replace(/_/g, ' ')}`,
      at: i.updatedAt,
    })),
    pipelineCount: pipeline.length,
    pendingActions,
    refreshedAt: new Date().toISOString(),
  });
}

/* ============================================================
   SCREEN 19 — TALENT DISCOVERY (PRIVACY & BLOCKLIST ENFORCED)
   ============================================================ */
export async function searchTalent(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }

  const {
    search,
    skill,
    location,
    minExp,
    maxSalary,
    remotePreference,
    availability,
    sort = 'relevance',
    page = '1',
    limit = '12',
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(40, Math.max(1, Number(limit) || 12));

  const allowedVisibilities: ProfileVisibility[] = membership.company.isVerified
    ? ['PUBLIC', 'COMPANIES_ONLY']
    : ['PUBLIC'];

  const where: Prisma.CandidateProfileWhereInput = {
    visibility: { in: allowedVisibilities },
    openToWork: true,
    discoveryPaused: false,
    user: { isActive: true },
    blockedBy: { none: { companyId: membership.companyId } },
  };

  if (search && typeof search === 'string' && search.trim()) {
    const q = search.trim();
    where.OR = [
      { headline: { contains: q, mode: 'insensitive' } },
      { bio: { contains: q, mode: 'insensitive' } },
      { preferredLocation: { contains: q, mode: 'insensitive' } },
      { user: { fullName: { contains: q, mode: 'insensitive' } } },
      { skills: { some: { skill: { name: { contains: q, mode: 'insensitive' } } } } },
    ];
  }
  if (location && typeof location === 'string' && location !== 'ALL') {
    where.preferredLocation = { contains: location, mode: 'insensitive' };
  }
  if (remotePreference && typeof remotePreference === 'string' && remotePreference !== 'ALL') {
    where.remotePreference = remotePreference;
  }
  if (availability && typeof availability === 'string' && availability !== 'ALL') {
    where.availability = availability;
  }
  if (minExp && !Number.isNaN(Number(minExp))) {
    where.yearsExperience = { gte: Number(minExp) };
  }
  if (maxSalary && !Number.isNaN(Number(maxSalary))) {
    where.expectedSalaryMin = { lte: Number(maxSalary) };
  }
  if (skill && typeof skill === 'string' && skill.trim()) {
    where.skills = { some: { skill: { name: { contains: skill.trim(), mode: 'insensitive' } } } };
  }

  const [rows, total, shortlistedIds] = await Promise.all([
    prisma.candidateProfile.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, avatarUrl: true, isVerified: true, privacySettings: true } },
        skills: { include: { skill: true } },
      },
      orderBy: sort === 'experience' ? { yearsExperience: 'desc' } : { updatedAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.candidateProfile.count({ where }),
    prisma.shortlistedCandidate.findMany({
      where: { companyId: membership.companyId },
      select: { candidateId: true },
    }),
  ]);

  const shortSet = new Set(shortlistedIds.map((s) => s.candidateId));

  // Filter restricted fields based on candidate privacySettings
  const candidates = rows.map((c) => {
    const priv = (c.user.privacySettings || {}) as Record<string, boolean>;
    const match = computeCandidateMatch(c, {
      skill: typeof skill === 'string' ? skill : undefined,
      location: typeof location === 'string' && location !== 'ALL' ? location : undefined,
      remotePreference: typeof remotePreference === 'string' && remotePreference !== 'ALL' ? remotePreference : undefined,
      minExp: minExp ? Number(minExp) : undefined,
      maxSalary: maxSalary ? Number(maxSalary) : undefined,
    });
    return {
      id: c.id,
      fullName: c.user.fullName,
      avatarUrl: c.user.avatarUrl,
      isVerified: c.user.isVerified,
      headline: c.headline,
      preferredLocation: c.preferredLocation,
      remotePreference: c.remotePreference,
      yearsExperience: c.yearsExperience,
      availability: c.availability,
      expectedSalaryMin: priv.showSalary === false ? null : c.expectedSalaryMin,
      expectedSalaryMax: priv.showSalary === false ? null : c.expectedSalaryMax,
      profileCompletion: c.profileCompletion,
      skills: c.skills.map((s) => ({ name: s.skill.name, level: s.level })),
      isShortlisted: shortSet.has(c.id),
      matchScore: match.matchScore,
      matchReasons: match.matchReasons,
      updatedAt: c.updatedAt,
    };
  });

  if (sort === 'relevance') {
    candidates.sort((a, b) => b.matchScore - a.matchScore);
  }

  res.json({
    companyVerified: membership.company.isVerified,
    candidates,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
}

export async function listSavedSearches(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const searches = await prisma.recruiterSavedSearch.findMany({
    where: { companyId: membership.companyId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ searches });
}

export async function createSavedSearch(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const name = String(req.body.name || '').trim();
  if (!name) {
    res.status(400).json({ error: 'Search name is required.' });
    return;
  }
  const created = await prisma.recruiterSavedSearch.create({
    data: {
      companyId: membership.companyId,
      creatorId: req.user.userId,
      name: name.slice(0, 80),
      query: String(req.body.query || '').slice(0, 120),
      filtersJson: (req.body.filtersJson || {}) as Prisma.InputJsonValue,
    },
  });
  res.status(201).json({ search: created });
}

export async function deleteSavedSearch(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  await prisma.recruiterSavedSearch.deleteMany({
    where: { id: String(req.params.id), companyId: membership.companyId },
  });
  res.json({ deleted: true });
}

/* ============================================================
   SCREEN 20 — CANDIDATE PROFILE DETAILS + NOTES + TAGS
   ============================================================ */
export async function getRecruiterCandidateDetail(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }

  const candidateId = String(req.params.candidateId);
  const candidate = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, isVerified: true, privacySettings: true } },
      skills: { include: { skill: true } },
      blockedBy: { where: { companyId: membership.companyId } },
    },
  });
  if (!candidate) {
    res.status(404).json({ error: 'Candidate not found.' });
    return;
  }

  const access = canViewCandidateProfile({
    visibility: candidate.visibility,
    isOwner: false,
    isAdmin: req.user.role === 'ADMIN',
    isVerifiedCompanyMember: membership.company.isVerified,
    isBlocked: candidate.blockedBy.length > 0 || candidate.discoveryPaused,
  });
  if (!access.allowed) {
    res.status(403).json({ error: access.reason });
    return;
  }

  // Record real PROFILE_OPEN event (used in Candidate Screen 11 performance!)
  await prisma.candidateProfileView.create({
    data: {
      candidateId: candidate.id,
      viewerUserId: req.user.userId,
      companyId: membership.companyId,
      eventType: 'PROFILE_OPEN',
    },
  });

  const priv = (candidate.user.privacySettings || {}) as Record<string, boolean>;
  const [notes, tags, shortlisted, pipeline] = await Promise.all([
    prisma.candidateInternalNote.findMany({
      where: {
        companyId: membership.companyId,
        candidateId: candidate.id,
        OR: [{ visibility: 'TEAM' }, { authorId: req.user.userId }],
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.candidateTag.findMany({ where: { companyId: membership.companyId, candidateId: candidate.id } }),
    prisma.shortlistedCandidate.findUnique({
      where: { companyId_candidateId: { companyId: membership.companyId, candidateId: candidate.id } },
    }),
    prisma.hiringPipeline.findUnique({
      where: { companyId_candidateId: { companyId: membership.companyId, candidateId: candidate.id } },
    }),
  ]);

  res.json({
    candidate: {
      id: candidate.id,
      fullName: candidate.user.fullName,
      email: priv.showEmail ? candidate.user.email : null,
      phone: priv.showPhone ? candidate.user.phone : null,
      avatarUrl: candidate.user.avatarUrl,
      isVerified: candidate.user.isVerified,
      headline: candidate.headline,
      bio: candidate.bio,
      preferredLocation: candidate.preferredLocation,
      remotePreference: candidate.remotePreference,
      yearsExperience: candidate.yearsExperience,
      availability: candidate.availability,
      expectedSalaryMin: priv.showSalary === false ? null : candidate.expectedSalaryMin,
      expectedSalaryMax: priv.showSalary === false ? null : candidate.expectedSalaryMax,
      salaryCurrency: candidate.salaryCurrency,
      education: candidate.education,
      experience: candidate.experience,
      internships: candidate.internships,
      projects: candidate.projects,
      certifications: candidate.certifications,
      achievements: candidate.achievements,
      languages: candidate.languages,
      githubUrl: candidate.githubUrl,
      linkedinUrl: candidate.linkedinUrl,
      portfolioUrl: candidate.portfolioUrl,
      skills: candidate.skills.map((s) => ({ name: s.skill.name, level: s.level })),
      updatedAt: candidate.updatedAt,
    },
    internal: {
      notes,
      tags: tags.map((t) => t.tag),
      isShortlisted: Boolean(shortlisted),
      pipelineStage: pipeline?.stage || null,
    },
  });
}

export async function addCandidateInternalNote(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const content = String(req.body.content || '').trim();
  if (!content) {
    res.status(400).json({ error: 'Note content is required.' });
    return;
  }
  const note = await prisma.candidateInternalNote.create({
    data: {
      companyId: membership.companyId,
      candidateId: String(req.params.candidateId),
      authorId: req.user.userId,
      authorName: membership.user.fullName,
      content: content.slice(0, 1500),
      visibility: req.body.visibility === 'PRIVATE' ? 'PRIVATE' : 'TEAM',
    },
  });
  res.status(201).json({ note });
}

export async function addCandidateTag(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const tag = String(req.body.tag || '').trim().slice(0, 40);
  if (!tag) {
    res.status(400).json({ error: 'Tag is required.' });
    return;
  }
  const created = await prisma.candidateTag.upsert({
    where: {
      companyId_candidateId_tag: {
        companyId: membership.companyId,
        candidateId: String(req.params.candidateId),
        tag,
      },
    },
    create: {
      companyId: membership.companyId,
      candidateId: String(req.params.candidateId),
      tag,
    },
    update: {},
  });
  res.status(201).json({ tag: created });
}

export async function removeCandidateTag(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  await prisma.candidateTag.deleteMany({
    where: {
      companyId: membership.companyId,
      candidateId: String(req.params.candidateId),
      tag: String(req.params.tag),
    },
  });
  res.json({ deleted: true });
}

/* ============================================================
   SCREEN 21 — SHORTLISTS (WITH TAGS & COMPARISON)
   ============================================================ */
export async function getRecruiterShortlists(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const [shortlist, tags, pipeline] = await Promise.all([
    prisma.shortlistedCandidate.findMany({
      where: { companyId: membership.companyId },
      include: {
        candidate: {
          include: {
            user: { select: { id: true, fullName: true, avatarUrl: true, isVerified: true } },
            skills: { include: { skill: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.candidateTag.findMany({ where: { companyId: membership.companyId } }),
    prisma.hiringPipeline.findMany({ where: { companyId: membership.companyId } }),
  ]);

  const stageMap = new Map(pipeline.map((p) => [p.candidateId, p.stage]));
  const items = shortlist.map((s) => ({
    id: s.id,
    candidateId: s.candidateId,
    notes: s.notes,
    createdAt: s.createdAt,
    stage: stageMap.get(s.candidateId) || 'SHORTLISTED',
    tags: tags.filter((t) => t.candidateId === s.candidateId).map((t) => t.tag),
    candidate: {
      id: s.candidate.id,
      fullName: s.candidate.user.fullName,
      headline: s.candidate.headline,
      preferredLocation: s.candidate.preferredLocation,
      remotePreference: s.candidate.remotePreference,
      yearsExperience: s.candidate.yearsExperience,
      availability: s.candidate.availability,
      skills: s.candidate.skills.map((sk) => sk.skill.name),
    },
  }));

  res.json({ shortlist: items, total: items.length });
}

/* ============================================================
   SCREEN 23 — INTERVIEW MANAGEMENT & FEEDBACK
   ============================================================ */
export async function getRecruiterInterviews(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const [interviews, feedback] = await Promise.all([
    prisma.interviewInvitation.findMany({
      where: { companyId: membership.companyId },
      include: {
        candidate: { include: { user: { select: { id: true, fullName: true } } } },
        sender: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.interviewFeedback.findMany({
      where: { companyId: membership.companyId },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  res.json({
    interviews: interviews.map((i) => ({
      ...i,
      feedback: feedback.filter((f) => f.invitationId === i.id),
    })),
  });
}

export async function submitInterviewFeedback(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const invitationId = String(req.params.id);
  const invitation = await prisma.interviewInvitation.findFirst({
    where: { id: invitationId, companyId: membership.companyId },
  });
  if (!invitation) {
    res.status(404).json({ error: 'Interview not found in your organisation.' });
    return;
  }
  const overall = String(req.body.overall || '').trim();
  if (!overall) {
    res.status(400).json({ error: 'Overall feedback is required.' });
    return;
  }
  const created = await prisma.interviewFeedback.create({
    data: {
      invitationId,
      companyId: membership.companyId,
      authorId: req.user.userId,
      authorName: membership.user.fullName,
      overall: overall.slice(0, 1500),
      technical: String(req.body.technical || '').slice(0, 800),
      communication: String(req.body.communication || '').slice(0, 800),
      recommendation: String(req.body.recommendation || 'PENDING_REVIEW'),
    },
  });
  res.status(201).json({ feedback: created });
}

/* ============================================================
   SCREEN 24 — RECRUITMENT PIPELINE
   ============================================================ */
export async function getRecruiterPipeline(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const pipeline = await prisma.hiringPipeline.findMany({
    where: { companyId: membership.companyId },
    include: {
      candidate: {
        include: {
          user: { select: { id: true, fullName: true } },
          skills: { include: { skill: true } },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ pipeline });
}

export async function transitionPipelineStage(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const candidateId = String(req.body.candidateId || '');
  const stage = String(req.body.stage || '') as PipelineStage;
  const note = String(req.body.note || '').slice(0, 300);

  const validStages = new Set(Object.values(PipelineStage));
  if (!candidateId || !validStages.has(stage)) {
    res.status(400).json({ error: 'Valid candidateId and pipeline stage are required.' });
    return;
  }

  const existing = await prisma.hiringPipeline.findUnique({
    where: { companyId_candidateId: { companyId: membership.companyId, candidateId } },
  });
  const prevLog = Array.isArray(existing?.activityLog) ? existing.activityLog : [];
  const nextLog = [
    ...prevLog,
    { stage, note, actor: membership.user.fullName, at: new Date().toISOString() },
  ];

  const updated = await prisma.hiringPipeline.upsert({
    where: { companyId_candidateId: { companyId: membership.companyId, candidateId } },
    create: {
      companyId: membership.companyId,
      candidateId,
      stage,
      notes: note || null,
      activityLog: nextLog as Prisma.InputJsonValue,
    },
    update: {
      stage,
      notes: note || existing?.notes || null,
      activityLog: nextLog as Prisma.InputJsonValue,
    },
  });

  await logSecurityEvent(req.user.userId, 'PIPELINE_STAGE_CHANGED', { candidateId, stage });
  res.json({ record: updated });
}

/* ============================================================
   SCREEN 25 — ANALYTICS & SAFE CSV EXPORT
   ============================================================ */
export async function getRecruiterAnalytics(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const companyId = membership.companyId;
  const [views, shortlists, invitations, pipeline, roles] = await Promise.all([
    prisma.candidateProfileView.count({ where: { companyId } }),
    prisma.shortlistedCandidate.count({ where: { companyId } }),
    prisma.interviewInvitation.findMany({ where: { companyId } }),
    prisma.hiringPipeline.findMany({ where: { companyId } }),
    prisma.jobRole.findMany({ where: { companyId } }),
  ]);

  const responded = invitations.filter((i) => ['ACCEPTED', 'REJECTED', 'SCHEDULED', 'COMPLETED'].includes(i.status));
  const accepted = invitations.filter((i) => ['ACCEPTED', 'SCHEDULED', 'COMPLETED'].includes(i.status));
  const completed = invitations.filter((i) => i.status === 'COMPLETED');
  const selected = pipeline.filter((p) => p.stage === 'SELECTED').length;

  res.json({
    kpis: {
      candidatesViewed: views,
      shortlisted: shortlists,
      invitationsSent: invitations.length,
      acceptanceRate: responded.length > 0 ? Math.round((accepted.length / responded.length) * 100) : null,
      interviewsScheduled: invitations.filter((i) => ['ACCEPTED', 'SCHEDULED', 'COMPLETED'].includes(i.status)).length,
      completionRate: accepted.length > 0 ? Math.round((completed.length / accepted.length) * 100) : null,
      selected,
    },
    funnel: [
      { stage: 'Viewed', count: views },
      { stage: 'Shortlisted', count: shortlists },
      { stage: 'Invited', count: invitations.length },
      { stage: 'Interviewed', count: completed.length },
      { stage: 'Selected', count: selected },
    ],
    roleBreakdown: roles.map((r) => ({
      roleId: r.id,
      title: r.title,
      department: r.department,
      location: r.location,
      invited: invitations.filter((i) => i.jobRoleId === r.id).length,
      accepted: invitations.filter((i) => i.jobRoleId === r.id && ['ACCEPTED', 'SCHEDULED', 'COMPLETED'].includes(i.status)).length,
    })),
    hasData: views > 0 || shortlists > 0 || invitations.length > 0,
  });
}

export async function exportRecruiterAnalyticsCsv(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const invitations = await prisma.interviewInvitation.findMany({
    where: { companyId: membership.companyId },
    select: {
      roleTitle: true,
      interviewType: true,
      salaryRange: true,
      status: true,
      createdAt: true,
      scheduledAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const header = ['Role', 'Interview Type', 'Salary Range', 'Status', 'Created Date', 'Scheduled Date'];
  const lines = [
    header.map(csvEscape).join(','),
    ...invitations.map((i) =>
      [
        i.roleTitle,
        i.interviewType,
        i.salaryRange,
        i.status,
        i.createdAt.toISOString(),
        i.scheduledAt ? i.scheduledAt.toISOString() : '',
      ]
        .map(csvEscape)
        .join(',')
    ),
  ];

  await logSecurityEvent(req.user.userId, 'ANALYTICS_EXPORTED', { rows: invitations.length });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="workverse-recruitment-analytics.csv"');
  res.send(lines.join('\n'));
}

/* ============================================================
   SCREEN 26 — RECRUITER CONVERSATIONS
   ============================================================ */
export async function getRecruiterConversations(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const invitations = await prisma.interviewInvitation.findMany({
    where: { companyId: membership.companyId },
    include: {
      candidate: { include: { user: { select: { id: true, fullName: true } } } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({
    conversations: invitations.map((inv) => ({
      invitationId: inv.id,
      roleTitle: inv.roleTitle,
      status: inv.status,
      scheduledAt: inv.scheduledAt,
      candidateName: inv.candidate.user.fullName,
      headline: inv.candidate.headline,
      lastMessage: inv.messages[0]
        ? { body: inv.messages[0].body, createdAt: inv.messages[0].createdAt, isMine: inv.messages[0].senderId === req.user!.userId }
        : { body: inv.message, createdAt: inv.createdAt, isMine: true },
    })),
  });
}

/* ============================================================
   SCREEN 27 — TEAM & SETTINGS
   ============================================================ */
export async function getRecruiterTeam(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const [members, savedSearches] = await Promise.all([
    prisma.companyMember.findMany({
      where: { companyId: membership.companyId },
      include: { user: { select: { id: true, fullName: true, email: true, isActive: true } } },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.recruiterSavedSearch.findMany({
      where: { companyId: membership.companyId },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  res.json({
    company: membership.company,
    currentUserIsOwner: membership.isOwner,
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      fullName: m.user.fullName,
      email: m.user.email,
      title: m.title,
      isOwner: m.isOwner,
      isActive: m.user.isActive,
      joinedAt: m.createdAt,
    })),
    savedSearches,
  });
}

export async function createRecruiterInvitation(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const membership = await resolveCompanyMembership(req.user.userId);
  if (!membership) {
    res.status(403).json({ error: 'Active company membership required.' });
    return;
  }
  const { candidateId, roleTitle, salaryRange, interviewType, scheduledAt, meetingLink, location, message, jobRoleId, employmentType } = req.body;
  if (!candidateId || !roleTitle || !salaryRange || !message) {
    res.status(400).json({ error: 'Candidate, role title, salary range, and message are required.' });
    return;
  }

  const candidate = await prisma.candidateProfile.findUnique({
    where: { id: String(candidateId) },
    include: { blockedBy: { where: { companyId: membership.companyId } }, user: { select: { id: true, fullName: true } } },
  });
  if (!candidate) {
    res.status(404).json({ error: 'Candidate not found.' });
    return;
  }
  if (candidate.blockedBy.length > 0 || candidate.discoveryPaused || candidate.visibility === 'PRIVATE') {
    res.status(403).json({ error: 'This candidate is not currently accepting invitations from your organisation.' });
    return;
  }

  const duplicate = await prisma.interviewInvitation.findFirst({
    where: {
      companyId: membership.companyId,
      candidateId: candidate.id,
      roleTitle: String(roleTitle).trim(),
      status: { in: ['PENDING', 'ACCEPTED', 'SCHEDULED'] },
    },
  });
  if (duplicate) {
    res.status(409).json({ error: 'An active invitation already exists for this candidate and role.' });
    return;
  }

  const invitation = await prisma.interviewInvitation.create({
    data: {
      companyId: membership.companyId,
      senderId: req.user.userId,
      candidateId: candidate.id,
      jobRoleId: jobRoleId || null,
      roleTitle: String(roleTitle).trim(),
      employmentType: String(employmentType || 'FULL_TIME'),
      salaryRange: String(salaryRange).trim(),
      message: String(message).trim(),
      interviewType: String(interviewType || 'VIDEO'),
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      meetingLink: meetingLink || null,
      location: location || null,
    },
  });

  await prisma.hiringPipeline.upsert({
    where: { companyId_candidateId: { companyId: membership.companyId, candidateId: candidate.id } },
    create: {
      companyId: membership.companyId,
      candidateId: candidate.id,
      stage: 'INVITED',
      activityLog: [{ stage: 'INVITED', note: `Invited for ${roleTitle}`, actor: membership.user.fullName, at: new Date().toISOString() }],
    },
    update: { stage: 'INVITED' },
  });

  await createNotification({
    userId: candidate.userId,
    type: 'INVITATION',
    title: `Interview Invitation from ${membership.company.name}`,
    message: `You were invited to interview for ${roleTitle} (${salaryRange}).`,
    link: '/candidate/invitations',
  });

  await logSecurityEvent(req.user.userId, 'INVITATION_SENT', { candidateId: candidate.id });
  res.status(201).json({ invitation });
}
