import { Response } from 'express';
import { Prisma, ProfileVisibility } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notification.service';
import {
  canViewCandidateProfile,
  computeCandidateMatch,
  computeProfileCompletion,
  validateInvitationTransition,
} from '../utils/matching';

export async function listCandidates(req: AuthRequest, res: Response): Promise<void> {
  try {
    const {
      search,
      skill,
      location,
      minExp,
      maxSalary,
      availability,
      remotePreference,
      sort = 'recent',
      page = '1',
      limit = '12',
    } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

    let viewerCompanyId: string | null = null;
    let isVerifiedCompanyMember = false;
    if (req.user?.role === 'COMPANY') {
      const m = await prisma.companyMember.findFirst({
        where: { userId: req.user.userId },
        include: { company: { select: { isVerified: true } } },
      });
      viewerCompanyId = m?.companyId || null;
      isVerifiedCompanyMember = Boolean(m?.company.isVerified);
    }

    const allowedVisibilities: ProfileVisibility[] =
      req.user?.role === 'ADMIN' || isVerifiedCompanyMember
        ? ['PUBLIC', 'COMPANIES_ONLY']
        : ['PUBLIC'];

    const where: Prisma.CandidateProfileWhereInput = {
      visibility: { in: allowedVisibilities },
      openToWork: true,
      user: { isActive: true },
      ...(viewerCompanyId
        ? { blockedBy: { none: { companyId: viewerCompanyId } } }
        : {}),
    };

    if (search && typeof search === 'string') {
      where.OR = [
        { headline: { contains: search, mode: 'insensitive' } },
        { bio: { contains: search, mode: 'insensitive' } },
        { user: { fullName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    if (location && typeof location === 'string') {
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

    if (skill && typeof skill === 'string') {
      where.skills = {
        some: {
          skill: { name: { contains: skill, mode: 'insensitive' } },
        },
      };
    }

    const orderBy: Prisma.CandidateProfileOrderByWithRelationInput =
      sort === 'experience' ? { yearsExperience: 'desc' } : { updatedAt: 'desc' };

    const [rawCandidates, total] = await Promise.all([
      prisma.candidateProfile.findMany({
        where,
        include: {
          user: {
            select: { id: true, fullName: true, avatarUrl: true, isVerified: true },
          },
          skills: { include: { skill: true } },
        },
        orderBy,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
      }),
      prisma.candidateProfile.count({ where }),
    ]);

    const enriched = rawCandidates.map((c) => {
      const match = computeCandidateMatch(c, {
        skill: typeof skill === 'string' ? skill : undefined,
        location: typeof location === 'string' ? location : undefined,
        remotePreference: typeof remotePreference === 'string' ? remotePreference : undefined,
        minExp: minExp ? Number(minExp) : undefined,
        maxSalary: maxSalary ? Number(maxSalary) : undefined,
      });
      return { ...c, ...match };
    });

    if (sort === 'relevance') {
      enriched.sort((a, b) => b.matchScore - a.matchScore);
    }

    res.json({
      candidates: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    console.error('listCandidates error:', err);
    res.status(500).json({ error: 'Failed to fetch candidates' });
  }
}

export async function getCandidateById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const candidate = await prisma.candidateProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, fullName: true, avatarUrl: true, isVerified: true } },
        skills: { include: { skill: true } },
      },
    });

    if (!candidate) {
      res.status(404).json({ error: 'Candidate profile not found' });
      return;
    }

    const isOwner = req.user?.userId === candidate.userId;
    const isAdmin = req.user?.role === 'ADMIN';
    let isVerifiedCompanyMember = false;
    let isBlocked = false;

    if (req.user?.role === 'COMPANY') {
      const membership = await prisma.companyMember.findFirst({
        where: { userId: req.user.userId },
        include: { company: { select: { isVerified: true } } },
      });
      if (membership) {
        isVerifiedCompanyMember = Boolean(membership.company.isVerified);
        const blocked = await prisma.blockedCompany.findUnique({
          where: {
            candidateId_companyId: { candidateId: candidate.id, companyId: membership.companyId },
          },
        });
        isBlocked = Boolean(blocked);
      }
    }

    const access = canViewCandidateProfile({
      visibility: candidate.visibility,
      isOwner,
      isAdmin,
      isVerifiedCompanyMember,
      isBlocked,
    });

    if (!access.allowed) {
      res.status(403).json({ error: access.reason });
      return;
    }

    res.json({ candidate });
  } catch (err) {
    console.error('getCandidateById error:', err);
    res.status(500).json({ error: 'Failed to fetch candidate profile' });
  }
}

export async function upsertCandidateProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { skills, ...profileData } = req.body;
    const profileCompletion = computeProfileCompletion({
      ...profileData,
      skillsCount: Array.isArray(skills) ? skills.length : 0,
      educationCount: Array.isArray(profileData.education) ? profileData.education.length : 0,
      experienceCount: Array.isArray(profileData.experience) ? profileData.experience.length : 0,
      projectsCount: Array.isArray(profileData.projects) ? profileData.projects.length : 0,
    });

    const profile = await prisma.$transaction(async (tx) => {
      const upserted = await tx.candidateProfile.upsert({
        where: { userId: req.user!.userId },
        create: {
          userId: req.user!.userId,
          ...profileData,
          profileCompletion,
        },
        update: {
          ...profileData,
          profileCompletion,
        },
      });

      if (Array.isArray(skills)) {
        await tx.candidateSkill.deleteMany({ where: { candidateId: upserted.id } });
        for (const item of skills) {
          const skillRecord = await tx.skill.upsert({
            where: { name: item.name.trim() },
            create: { name: item.name.trim() },
            update: {},
          });
          await tx.candidateSkill.create({
            data: {
              candidateId: upserted.id,
              skillId: skillRecord.id,
              level: item.level || 'Intermediate',
            },
          });
        }
      }

      return tx.candidateProfile.findUnique({
        where: { id: upserted.id },
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true, email: true } },
          skills: { include: { skill: true } },
        },
      });
    });

    res.json({ candidate: profile });
  } catch (err) {
    console.error('upsertCandidateProfile error:', err);
    res.status(500).json({ error: 'Failed to save candidate profile' });
  }
}

export async function listSkills(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const skills = await prisma.skill.findMany({ orderBy: { name: 'asc' } });
    res.json({ skills });
  } catch {
    res.status(500).json({ error: 'Failed to load skills' });
  }
}

export async function getMyCompany(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
      include: {
        company: {
          include: {
            jobRoles: { orderBy: { createdAt: 'desc' } },
            workspaces: { select: { id: true, name: true, city: true, isVerified: true } },
          },
        },
      },
    });
    res.json({ company: membership?.company || null });
  } catch {
    res.status(500).json({ error: 'Failed to load company' });
  }
}

export async function upsertMyCompany(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const existingMembership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });

    if (existingMembership) {
      const updated = await prisma.company.update({
        where: { id: existingMembership.companyId },
        data: req.body,
      });
      res.json({ company: updated });
      return;
    }

    const slug =
      req.body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') +
      '-' +
      Math.random().toString(36).slice(2, 6);

    const company = await prisma.$transaction(async (tx) => {
      const created = await tx.company.create({
        data: { ...req.body, slug },
      });
      await tx.companyMember.create({
        data: {
          companyId: created.id,
          userId: req.user!.userId,
          title: 'Owner',
          isOwner: true,
        },
      });
      return created;
    });

    res.status(201).json({ company });
  } catch (err) {
    console.error('upsertMyCompany error:', err);
    res.status(500).json({ error: 'Failed to save company profile' });
  }
}

export async function createJobRole(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });
    if (!membership) {
      res.status(400).json({ error: 'Create your company profile before adding job roles' });
      return;
    }

    const role = await prisma.jobRole.create({
      data: {
        ...req.body,
        companyId: membership.companyId,
      },
    });
    res.status(201).json({ jobRole: role });
  } catch (err) {
    console.error('createJobRole error:', err);
    res.status(500).json({ error: 'Failed to create job role' });
  }
}

export async function deleteJobRole(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const id = String(req.params.id);
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });

    const role = await prisma.jobRole.findUnique({ where: { id } });
    if (!role || (role.companyId !== membership?.companyId && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Not authorized to delete this job role' });
      return;
    }

    await prisma.jobRole.delete({ where: { id } });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete job role' });
  }
}

export async function sendInvitation(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
      include: { company: true },
    });

    if (!membership) {
      res.status(400).json({ error: 'Company profile required to send interview invitations' });
      return;
    }

    const candidate = await prisma.candidateProfile.findUnique({
      where: { id: req.body.candidateId },
      include: {
        user: { select: { id: true, fullName: true } },
        blockedBy: { where: { companyId: membership.companyId } },
      },
    });

    if (!candidate) {
      res.status(404).json({ error: 'Candidate not found' });
      return;
    }

    if (candidate.blockedBy.length > 0) {
      res.status(403).json({ error: 'This candidate is not accepting invitations from your company' });
      return;
    }

    const invitation = await prisma.interviewInvitation.create({
      data: {
        companyId: membership.companyId,
        senderId: req.user.userId,
        candidateId: candidate.id,
        jobRoleId: req.body.jobRoleId || null,
        workspaceId: req.body.workspaceId || null,
        roleTitle: req.body.roleTitle,
        jobDescription: req.body.jobDescription || null,
        employmentType: req.body.employmentType || 'FULL_TIME',
        salaryRange: req.body.salaryRange,
        message: req.body.message,
        interviewType: req.body.interviewType,
        scheduledAt: req.body.scheduledAt ? new Date(req.body.scheduledAt) : null,
        meetingLink: req.body.meetingLink || null,
        location: req.body.location || null,
      },
      include: {
        company: { select: { id: true, name: true, location: true, isVerified: true } },
        workspace: { select: { id: true, name: true, address: true, city: true } },
        candidate: {
          include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
        },
      },
    });

    await prisma.hiringPipeline.upsert({
      where: {
        companyId_candidateId: { companyId: membership.companyId, candidateId: candidate.id },
      },
      create: {
        companyId: membership.companyId,
        candidateId: candidate.id,
        stage: 'INVITED',
        activityLog: [{ stage: 'INVITED', note: `Invited for ${req.body.roleTitle}`, at: new Date().toISOString() }],
      },
      update: {
        stage: 'INVITED',
      },
    });

    await createNotification({
      userId: candidate.userId,
      type: 'INVITATION',
      title: `Interview Invitation from ${membership.company.name}`,
      message: `You were invited to interview for ${req.body.roleTitle} (${req.body.salaryRange}).`,
      link: '/dashboard',
    });

    res.status(201).json({ invitation });
  } catch (err) {
    console.error('sendInvitation error:', err);
    res.status(500).json({ error: 'Failed to send invitation' });
  }
}

export async function listInvitations(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (req.user.role === 'CANDIDATE') {
      const profile = await prisma.candidateProfile.findUnique({
        where: { userId: req.user.userId },
      });
      if (!profile) {
        res.json({ invitations: [] });
        return;
      }
      const invitations = await prisma.interviewInvitation.findMany({
        where: { candidateId: profile.id },
        select: {
          id: true,
          companyId: true,
          candidateId: true,
          roleTitle: true,
          jobDescription: true,
          employmentType: true,
          salaryRange: true,
          message: true,
          interviewType: true,
          scheduledAt: true,
          rescheduleRequestedAt: true,
          meetingLink: true,
          location: true,
          status: true,
          candidateNotes: true,
          createdAt: true,
          company: { select: { id: true, name: true, location: true, industry: true, isVerified: true } },
          workspace: { select: { id: true, name: true, address: true, city: true } },
          sender: { select: { fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
      res.json({ invitations });
      return;
    }

    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });

    if (!membership) {
      res.json({ invitations: [] });
      return;
    }

    const invitations = await prisma.interviewInvitation.findMany({
      where: { companyId: membership.companyId },
      include: {
        candidate: {
          include: {
            user: { select: { id: true, fullName: true, avatarUrl: true } },
            skills: { include: { skill: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ invitations });
  } catch (err) {
    console.error('listInvitations error:', err);
    res.status(500).json({ error: 'Failed to load invitations' });
  }
}

export async function updateInvitationStatus(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const id = String(req.params.id);
    const { status, scheduledAt, rescheduleRequestedAt, candidateNotes, internalNotes, meetingLink } = req.body;

    const invitation = await prisma.interviewInvitation.findUnique({
      where: { id },
      include: {
        candidate: true,
        company: true,
      },
    });

    if (!invitation) {
      res.status(404).json({ error: 'Invitation not found' });
      return;
    }

    const isCandidateOwner = invitation.candidate.userId === req.user.userId;
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId, companyId: invitation.companyId },
    });
    const isCompanyOwner = Boolean(membership);

    if (!isCandidateOwner && !isCompanyOwner && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Not authorized to update this invitation' });
      return;
    }

    const actorRole: 'CANDIDATE' | 'COMPANY' | 'ADMIN' = isCandidateOwner
      ? 'CANDIDATE'
      : isCompanyOwner
      ? 'COMPANY'
      : 'ADMIN';

    try {
      validateInvitationTransition({
        currentStatus: invitation.status,
        nextStatus: status,
        actorRole,
        hasRecruiterFields: Boolean(scheduledAt || meetingLink || internalNotes !== undefined),
        hasCandidateFields: Boolean(rescheduleRequestedAt || candidateNotes !== undefined),
      });
    } catch (tErr) {
      const errStatus = (tErr as Error & { status?: number }).status || 400;
      res.status(errStatus).json({ error: (tErr as Error).message });
      return;
    }

    const updated = await prisma.interviewInvitation.update({
      where: { id },
      data: {
        status,
        ...(scheduledAt && actorRole !== 'CANDIDATE' ? { scheduledAt: new Date(scheduledAt) } : {}),
        ...(rescheduleRequestedAt && actorRole !== 'COMPANY'
          ? { rescheduleRequestedAt: new Date(rescheduleRequestedAt) }
          : {}),
        ...(candidateNotes !== undefined && actorRole !== 'COMPANY' ? { candidateNotes } : {}),
        ...(internalNotes !== undefined && actorRole !== 'CANDIDATE' ? { internalNotes } : {}),
        ...(meetingLink !== undefined && actorRole !== 'CANDIDATE' ? { meetingLink } : {}),
      },
      include: {
        company: { select: { id: true, name: true, location: true } },
        workspace: { select: { id: true, name: true, address: true, city: true } },
        candidate: { include: { user: { select: { id: true, fullName: true } } } },
      },
    });

    const stageMap: Record<string, string> = {
      ACCEPTED: 'ACCEPTED',
      REJECTED: 'REJECTED',
      SCHEDULED: 'INTERVIEW_SCHEDULED',
      COMPLETED: 'INTERVIEW_COMPLETED',
    };
    if (stageMap[status]) {
      await prisma.hiringPipeline.upsert({
        where: {
          companyId_candidateId: {
            companyId: invitation.companyId,
            candidateId: invitation.candidateId,
          },
        },
        create: {
          companyId: invitation.companyId,
          candidateId: invitation.candidateId,
          stage: stageMap[status] as any,
          activityLog: [{ stage: stageMap[status], note: `Invitation ${status}`, at: new Date().toISOString() }],
        },
        update: { stage: stageMap[status] as any },
      });
    }

    const notifyUserId = isCandidateOwner ? invitation.senderId : invitation.candidate.userId;
    await createNotification({
      userId: notifyUserId,
      type: 'INVITATION',
      title: `Interview ${status.toLowerCase()}`,
      message: `${invitation.roleTitle} at ${invitation.company.name} is now ${status}.`,
      link: '/dashboard',
    });

    res.json({ invitation: updated });
  } catch (err) {
    console.error('updateInvitationStatus error:', err);
    res.status(500).json({ error: 'Failed to update invitation' });
  }
}

export async function listShortlist(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });
    if (!membership) {
      res.json({ shortlist: [] });
      return;
    }
    const shortlist = await prisma.shortlistedCandidate.findMany({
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
    });
    res.json({ shortlist });
  } catch {
    res.status(500).json({ error: 'Failed to load shortlist' });
  }
}

export async function addToShortlist(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });
    if (!membership) {
      res.status(400).json({ error: 'Company profile required to shortlist candidates' });
      return;
    }
    const { candidateId, notes } = req.body;
    const item = await prisma.shortlistedCandidate.upsert({
      where: {
        companyId_candidateId: { companyId: membership.companyId, candidateId },
      },
      create: { companyId: membership.companyId, candidateId, notes: notes || null },
      update: { notes: notes || null },
    });
    res.status(201).json({ item });
  } catch {
    res.status(500).json({ error: 'Failed to shortlist candidate' });
  }
}

export async function removeFromShortlist(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });
    if (!membership) {
      res.status(403).json({ error: 'Not authorized' });
      return;
    }
    const candidateId = String(req.params.candidateId);
    await prisma.shortlistedCandidate.deleteMany({
      where: { companyId: membership.companyId, candidateId },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to remove candidate from shortlist' });
  }
}

export async function getPipeline(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });
    if (!membership) {
      res.json({ pipeline: [] });
      return;
    }
    const pipeline = await prisma.hiringPipeline.findMany({
      where: { companyId: membership.companyId },
      include: {
        candidate: {
          include: {
            user: { select: { id: true, fullName: true, avatarUrl: true } },
            skills: { include: { skill: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ pipeline });
  } catch {
    res.status(500).json({ error: 'Failed to load hiring pipeline' });
  }
}

export async function upsertPipelineStage(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
    });
    if (!membership) {
      res.status(403).json({ error: 'Company membership required' });
      return;
    }
    const candidateId = String(req.params.candidateId);
    const { stage, notes } = req.body;

    const existing = await prisma.hiringPipeline.findUnique({
      where: { companyId_candidateId: { companyId: membership.companyId, candidateId } },
    });
    const prevLog = Array.isArray(existing?.activityLog) ? existing.activityLog : [];
    const nextLog = [...prevLog, { stage, note: notes || '', at: new Date().toISOString() }];

    const entry = await prisma.hiringPipeline.upsert({
      where: { companyId_candidateId: { companyId: membership.companyId, candidateId } },
      create: {
        companyId: membership.companyId,
        candidateId,
        stage,
        notes: notes || null,
        activityLog: nextLog,
      },
      update: {
        stage,
        ...(notes !== undefined ? { notes } : {}),
        activityLog: nextLog,
      },
    });
    res.json({ entry });
  } catch {
    res.status(500).json({ error: 'Failed to update pipeline stage' });
  }
}

export async function listPublicCompanies(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const companies = await prisma.company.findMany({
      where: { isVerified: true },
      select: { id: true, name: true, industry: true, location: true, size: true, description: true },
      orderBy: { createdAt: 'desc' },
      take: 12,
    });
    res.json({ companies });
  } catch {
    res.status(500).json({ error: 'Failed to load companies' });
  }
}

export async function listBlockedCompanies(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const profile = await prisma.candidateProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) {
      res.json({ blocked: [] });
      return;
    }
    const blocked = await prisma.blockedCompany.findMany({
      where: { candidateId: profile.id },
      include: { company: { select: { id: true, name: true, industry: true, location: true } } },
    });
    res.json({ blocked });
  } catch {
    res.status(500).json({ error: 'Failed to load blocked companies' });
  }
}

export async function blockCompany(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const profile = await prisma.candidateProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) {
      res.status(400).json({ error: 'Candidate profile required' });
      return;
    }
    const { companyId, reason } = req.body;
    const item = await prisma.blockedCompany.upsert({
      where: { candidateId_companyId: { candidateId: profile.id, companyId } },
      create: { candidateId: profile.id, companyId, reason: reason || null },
      update: { reason: reason || null },
    });
    res.status(201).json({ item });
  } catch {
    res.status(500).json({ error: 'Failed to block company' });
  }
}

export async function unblockCompany(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const profile = await prisma.candidateProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) {
      res.status(400).json({ error: 'Candidate profile required' });
      return;
    }
    await prisma.blockedCompany.deleteMany({
      where: { candidateId: profile.id, companyId: String(req.params.companyId) },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to unblock company' });
  }
}

export async function listInvitationMessages(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const invitationId = String(req.params.id);
    const inv = await prisma.interviewInvitation.findUnique({
      where: { id: invitationId },
      include: { candidate: true },
    });
    if (!inv) {
      res.status(404).json({ error: 'Invitation not found' });
      return;
    }
    const isCand = inv.candidate.userId === req.user.userId;
    const isComp = Boolean(
      await prisma.companyMember.findFirst({
        where: { userId: req.user.userId, companyId: inv.companyId },
      })
    );
    if (!isCand && !isComp && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Not authorized to view this message thread' });
      return;
    }
    const messages = await prisma.message.findMany({
      where: { invitationId },
      include: { sender: { select: { id: true, fullName: true, role: true } } },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ messages });
  } catch {
    res.status(500).json({ error: 'Failed to load messages' });
  }
}

export async function sendInvitationMessage(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const invitationId = String(req.params.id);
    const inv = await prisma.interviewInvitation.findUnique({
      where: { id: invitationId },
      include: { candidate: true, company: true },
    });
    if (!inv) {
      res.status(404).json({ error: 'Invitation not found' });
      return;
    }
    const isCand = inv.candidate.userId === req.user.userId;
    const isComp = Boolean(
      await prisma.companyMember.findFirst({
        where: { userId: req.user.userId, companyId: inv.companyId },
      })
    );
    if (!isCand && !isComp && req.user.role !== 'ADMIN') {
      res.status(403).json({ error: 'Not authorized to message on this invitation' });
      return;
    }
    const message = await prisma.message.create({
      data: { invitationId, senderId: req.user.userId, body: req.body.body },
      include: { sender: { select: { id: true, fullName: true, role: true } } },
    });
    await createNotification({
      userId: isCand ? inv.senderId : inv.candidate.userId,
      type: 'INVITATION',
      title: 'New Interview Message',
      message: `New message regarding ${inv.roleTitle} at ${inv.company.name}.`,
      link: '/dashboard',
    });
    res.status(201).json({ message });
  } catch {
    res.status(500).json({ error: 'Failed to send message' });
  }
}

export async function verifyCandidateSkill(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const profile = await prisma.candidateProfile.findUnique({ where: { userId: req.user.userId } });
    if (!profile) {
      res.status(404).json({ error: 'Candidate profile not found' });
      return;
    }
    const skillId = String(req.params.skillId);
    const updated = await prisma.candidateSkill.update({
      where: { candidateId_skillId: { candidateId: profile.id, skillId } },
      data: { isVerified: true },
      include: { skill: true },
    });
    res.json({ skill: updated });
  } catch {
    res.status(500).json({ error: 'Failed to verify skill' });
  }
}

export async function getCandidateSuggestions(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: req.user.userId },
      include: { skills: true },
    });
    if (!profile) {
      res.json({ suggestions: ['Create your candidate profile to unlock direct invitations.'] });
      return;
    }
    const suggestions: string[] = [];
    if (profile.skills.length < 3) suggestions.push('Add at least 3 skills to improve match visibility.');
    if (!profile.skills.some((s) => s.isVerified)) suggestions.push('Verify at least one core skill for a Verified Skill badge.');
    if (!profile.resumeUrl && !profile.portfolioUrl) suggestions.push('Add a resume or portfolio link to boost recruiter trust.');
    if (!profile.expectedSalaryMin) suggestions.push('Specify your expected salary range for transparent invitations.');
    res.json({ suggestions, profileCompletion: profile.profileCompletion });
  } catch {
    res.status(500).json({ error: 'Failed to load suggestions' });
  }
}

export async function listCompanyTeam(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({ where: { userId: req.user.userId } });
    if (!membership) {
      res.json({ team: [] });
      return;
    }
    const team = await prisma.companyMember.findMany({
      where: { companyId: membership.companyId },
      include: { user: { select: { id: true, fullName: true, email: true, role: true } } },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ team });
  } catch {
    res.status(500).json({ error: 'Failed to load company team' });
  }
}

export async function inviteCompanyMember(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({ where: { userId: req.user.userId } });
    if (!membership || (!membership.isOwner && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Only company owners can add team members' });
      return;
    }
    const targetUser = await prisma.user.findUnique({
      where: { email: String(req.body.email).toLowerCase() },
    });
    if (!targetUser) {
      res.status(404).json({ error: 'No WORKVERSE user found with this email' });
      return;
    }
    const added = await prisma.companyMember.upsert({
      where: { companyId_userId: { companyId: membership.companyId, userId: targetUser.id } },
      create: {
        companyId: membership.companyId,
        userId: targetUser.id,
        title: req.body.title || 'Recruiter',
        isOwner: false,
      },
      update: { title: req.body.title || 'Recruiter' },
      include: { user: { select: { id: true, fullName: true, email: true, role: true } } },
    });
    res.status(201).json({ member: added });
  } catch {
    res.status(500).json({ error: 'Failed to add team member' });
  }
}

export async function removeCompanyMember(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const membership = await prisma.companyMember.findFirst({ where: { userId: req.user.userId } });
    if (!membership || (!membership.isOwner && req.user.role !== 'ADMIN')) {
      res.status(403).json({ error: 'Only company owners can remove team members' });
      return;
    }
    await prisma.companyMember.deleteMany({
      where: { id: String(req.params.memberId), companyId: membership.companyId, isOwner: false },
    });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to remove team member' });
  }
}
