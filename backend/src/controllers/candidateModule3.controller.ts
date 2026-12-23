import path from 'path';
import os from 'os';
import fs from 'fs';
import crypto from 'crypto';
import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { logSecurityEvent } from '../utils/authSecurity';

const PRIVATE_RESUME_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'workverse_private_resumes')
  : path.resolve(process.cwd(), 'private_resumes');

function ensurePrivateResumeDir(): void {
  if (!fs.existsSync(PRIVATE_RESUME_DIR)) {
    fs.mkdirSync(PRIVATE_RESUME_DIR, { recursive: true });
  }
}

export interface CompletionBreakdownItem {
  key: string;
  label: string;
  weight: number;
  earned: number;
  done: boolean;
  actionLink: string;
  hint: string;
}

export function computeWeightedCompletion(profile: {
  fullName?: string | null;
  preferredLocation?: string | null;
  headline?: string | null;
  bio?: string | null;
  education?: unknown;
  experience?: unknown;
  internships?: unknown;
  skillsCount?: number;
  projects?: unknown;
  certifications?: unknown;
  achievements?: unknown;
  preferredRoles?: unknown;
  careerPreferences?: unknown;
  resumesCount?: number;
  resumeUrl?: string | null;
}): { total: number; items: CompletionBreakdownItem[] } {
  const arrLen = (v: unknown) => (Array.isArray(v) ? v.length : 0);
  const hasBasic = Boolean(profile.fullName && profile.preferredLocation);
  const hasSummary = Boolean(
    profile.headline && profile.headline.trim().length >= 5 && profile.bio && profile.bio.trim().length >= 20
  );
  const hasEdu = arrLen(profile.education) > 0;
  // Students/freshers are not penalized: internships count equally toward experience!
  const hasExp = arrLen(profile.experience) > 0 || arrLen(profile.internships) > 0;
  const hasSkills = (profile.skillsCount || 0) >= 2;
  const hasProjects = arrLen(profile.projects) > 0;
  const hasCertsOrAchievements = arrLen(profile.certifications) > 0 || arrLen(profile.achievements) > 0;
  const hasPrefs = Boolean(
    arrLen(profile.preferredRoles) > 0 ||
    (profile.careerPreferences && typeof profile.careerPreferences === 'object' && Object.keys(profile.careerPreferences as object).length > 0)
  );
  const hasResume = (profile.resumesCount || 0) > 0 || Boolean(profile.resumeUrl);

  const items: CompletionBreakdownItem[] = [
    {
      key: 'basic',
      label: 'Basic information',
      weight: 10,
      earned: hasBasic ? 10 : 0,
      done: hasBasic,
      actionLink: '/candidate/profile#header',
      hint: 'Add your name and preferred city.',
    },
    {
      key: 'summary',
      label: 'Headline & summary',
      weight: 15,
      earned: hasSummary ? 15 : 0,
      done: hasSummary,
      actionLink: '/candidate/profile#summary',
      hint: 'Write a clear headline and professional story.',
    },
    {
      key: 'education',
      label: 'Education',
      weight: 10,
      earned: hasEdu ? 10 : 0,
      done: hasEdu,
      actionLink: '/candidate/profile#education',
      hint: 'Add your degree, institution, and timeline.',
    },
    {
      key: 'experience',
      label: 'Experience or internships',
      weight: 15,
      earned: hasExp ? 15 : 0,
      done: hasExp,
      actionLink: '/candidate/profile#experience',
      hint: 'Work history or internships both count fully.',
    },
    {
      key: 'skills',
      label: 'Technical & soft skills',
      weight: 15,
      earned: hasSkills ? 15 : 0,
      done: hasSkills,
      actionLink: '/candidate/profile#skills',
      hint: 'Add at least 2 skills recruiters filter on.',
    },
    {
      key: 'projects',
      label: 'Projects',
      weight: 15,
      earned: hasProjects ? 15 : 0,
      done: hasProjects,
      actionLink: '/candidate/profile#projects',
      hint: 'Showcase practical or academic projects.',
    },
    {
      key: 'certs',
      label: 'Certifications & achievements',
      weight: 5,
      earned: hasCertsOrAchievements ? 5 : 0,
      done: hasCertsOrAchievements,
      actionLink: '/candidate/profile#certifications',
      hint: 'Add credentials, awards, or hackathons.',
    },
    {
      key: 'prefs',
      label: 'Career preferences',
      weight: 5,
      earned: hasPrefs ? 5 : 0,
      done: hasPrefs,
      actionLink: '/candidate/preferences',
      hint: 'Set target roles, work mode, and CTC band.',
    },
    {
      key: 'resume',
      label: 'Resume (PDF)',
      weight: 10,
      earned: hasResume ? 10 : 0,
      done: hasResume,
      actionLink: '/candidate/resume',
      hint: 'Upload a PDF resume to your private library.',
    },
  ];

  const total = items.reduce((sum, i) => sum + i.earned, 0);
  return { total, items };
}

async function ensureCandidateProfile(userId: string) {
  let profile = await prisma.candidateProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, isVerified: true, privacySettings: true } },
      skills: { include: { skill: true } },
      resumes: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!profile) {
    profile = await prisma.candidateProfile.create({
      data: {
        userId,
        headline: 'Open to New Opportunities',
        bio: 'Exploring reverse recruitment and flexible workspaces on WORKVERSE.',
        preferredLocation: 'Mumbai',
        visibility: 'COMPANIES_ONLY',
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true, isVerified: true, privacySettings: true } },
        skills: { include: { skill: true } },
        resumes: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
      },
    });
  }
  return profile;
}

/* ============================================================
   SCREEN 11 — CANDIDATE DASHBOARD
   ============================================================ */
export async function getCandidateDashboard(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    const rangeDays = [7, 30, 90].includes(Number(req.query.range)) ? Number(req.query.range) : 30;
    const since = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000);

    const profile = await ensureCandidateProfile(req.user.userId);
    const completion = computeWeightedCompletion({
      fullName: profile.user.fullName,
      preferredLocation: profile.preferredLocation,
      headline: profile.headline,
      bio: profile.bio,
      education: profile.education,
      experience: profile.experience,
      internships: profile.internships,
      skillsCount: profile.skills.length,
      projects: profile.projects,
      certifications: profile.certifications,
      achievements: profile.achievements,
      preferredRoles: profile.preferredRoles,
      careerPreferences: profile.careerPreferences,
      resumesCount: profile.resumes.length,
      resumeUrl: profile.resumeUrl,
    });

    const [invitations, viewEvents, events, unreadMessagesCount, blockedCount] = await Promise.all([
      prisma.interviewInvitation.findMany({
        where: { candidateId: profile.id },
        select: {
          id: true,
          roleTitle: true,
          salaryRange: true,
          interviewType: true,
          scheduledAt: true,
          status: true,
          createdAt: true,
          company: { select: { id: true, name: true, location: true, isVerified: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.candidateProfileView.findMany({
        where: { candidateId: profile.id, createdAt: { gte: since } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.event.findMany({
        where: { eventDate: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        orderBy: { eventDate: 'asc' },
        take: 3,
        select: { id: true, title: true, city: true, category: true, eventDate: true, venue: true },
      }),
      prisma.message.count({
        where: {
          invitation: { candidateId: profile.id },
          senderId: { not: req.user.userId },
        },
      }),
      prisma.blockedCompany.count({ where: { candidateId: profile.id } }),
    ]);

    const searchAppearances = viewEvents.filter((v) => v.eventType === 'SEARCH_APPEARANCE').length;
    const profileOpenings = viewEvents.filter((v) => v.eventType === 'PROFILE_OPEN').length;
    const shortlistAdds = viewEvents.filter((v) => v.eventType === 'SHORTLIST_ADDED').length;

    const counts = {
      pending: invitations.filter((i) => i.status === 'PENDING').length,
      accepted: invitations.filter((i) => i.status === 'ACCEPTED').length,
      scheduled: invitations.filter((i) => i.status === 'SCHEDULED').length,
      reschedule: invitations.filter((i) => i.status === 'RESCHEDULE_REQUESTED').length,
      completed: invitations.filter((i) => i.status === 'COMPLETED').length,
      total: invitations.length,
    };

    const recommendations = completion.items
      .filter((i) => !i.done)
      .slice(0, 3)
      .map((i) => ({
        type: 'PROFILE_IMPROVEMENT',
        title: `Add ${i.label.toLowerCase()} (+${i.weight}%)`,
        reason: i.hint,
        link: i.actionLink,
      }));

    if (events.length > 0) {
      recommendations.push({
        type: 'EVENT',
        title: `${events[0].title} (${events[0].city})`,
        reason: `Suggested networking event matching Phase 1 career hub (${events[0].category}).`,
        link: '/events',
      });
    }

    res.json({
      profile: {
        id: profile.id,
        fullName: profile.user.fullName,
        email: profile.user.email,
        avatarUrl: profile.user.avatarUrl,
        headline: profile.headline,
        preferredLocation: profile.preferredLocation,
        visibility: profile.visibility,
        discoveryPaused: profile.discoveryPaused,
        openToWork: profile.openToWork,
        updatedAt: profile.updatedAt,
        skillsCount: profile.skills.length,
        resumesCount: profile.resumes.length,
        blockedCount,
      },
      completion,
      performance: {
        rangeDays,
        searchAppearances,
        profileOpenings,
        shortlistAdds,
        invitationsReceived: invitations.length,
        hasRecordedData: viewEvents.length > 0 || invitations.length > 0,
      },
      invitationCounts: counts,
      invitations: invitations.slice(0, 5),
      recentActivity: [
        ...invitations.slice(0, 4).map((inv) => ({
          id: `inv-${inv.id}`,
          type: 'INVITATION',
          title: `Interview invitation from ${inv.company.name}`,
          subtitle: `${inv.roleTitle} · ${inv.status}`,
          at: inv.createdAt,
          link: '/candidate/invitations',
        })),
        ...viewEvents.slice(0, 4).map((v) => ({
          id: `view-${v.id}`,
          type: v.eventType,
          title:
            v.eventType === 'SHORTLIST_ADDED'
              ? 'A verified employer shortlisted your profile'
              : v.eventType === 'SEARCH_APPEARANCE'
                ? 'Your profile appeared in recruiter search'
                : 'A verified employer viewed your profile',
          subtitle: 'Identity kept confidential unless invited',
          at: v.createdAt,
          link: '/candidate/activity',
        })),
      ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()).slice(0, 6),
      recommendations,
      unreadMessagesCount,
    });
  } catch (err) {
    console.error('getCandidateDashboard error:', err);
    res.status(500).json({ error: 'Failed to load candidate dashboard' });
  }
}

/* ============================================================
   SCREEN 12 — FULL CANDIDATE PROFILE EDITOR
   ============================================================ */
export async function getMyCandidateProfile(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const completion = computeWeightedCompletion({
    fullName: profile.user.fullName,
    preferredLocation: profile.preferredLocation,
    headline: profile.headline,
    bio: profile.bio,
    education: profile.education,
    experience: profile.experience,
    internships: profile.internships,
    skillsCount: profile.skills.length,
    projects: profile.projects,
    certifications: profile.certifications,
    achievements: profile.achievements,
    preferredRoles: profile.preferredRoles,
    careerPreferences: profile.careerPreferences,
    resumesCount: profile.resumes.length,
    resumeUrl: profile.resumeUrl,
  });
  res.json({ profile, completion });
}

export async function updateMyCandidateProfile(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    const existing = await ensureCandidateProfile(req.user.userId);
    const body = req.body || {};

    const skillsInput: { name: string; level?: string }[] | undefined = Array.isArray(body.skills)
      ? body.skills
      : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      if (skillsInput) {
        await tx.candidateSkill.deleteMany({ where: { candidateId: existing.id } });
        for (const item of skillsInput) {
          const cleanName = String(item.name || '').trim();
          if (!cleanName) continue;
          const skill = await tx.skill.upsert({
            where: { name: cleanName },
            create: { name: cleanName },
            update: {},
          });
          await tx.candidateSkill.create({
            data: {
              candidateId: existing.id,
              skillId: skill.id,
              level: item.level || 'Intermediate',
            },
          });
        }
      }

      const nextData = {
        headline: body.headline ?? existing.headline,
        bio: body.bio ?? existing.bio,
        preferredLocation: body.preferredLocation ?? existing.preferredLocation,
        yearsExperience: body.yearsExperience !== undefined ? Number(body.yearsExperience) : existing.yearsExperience,
        education: (body.education ?? existing.education) as Prisma.InputJsonValue,
        experience: (body.experience ?? existing.experience) as Prisma.InputJsonValue,
        internships: (body.internships ?? existing.internships) as Prisma.InputJsonValue,
        projects: (body.projects ?? existing.projects) as Prisma.InputJsonValue,
        certifications: Array.isArray(body.certifications) ? body.certifications : existing.certifications,
        achievements: (body.achievements ?? existing.achievements) as Prisma.InputJsonValue,
        languages: (body.languages ?? existing.languages) as Prisma.InputJsonValue,
        portfolioUrl: body.portfolioUrl !== undefined ? (body.portfolioUrl || null) : existing.portfolioUrl,
        githubUrl: body.githubUrl !== undefined ? (body.githubUrl || null) : existing.githubUrl,
        linkedinUrl: body.linkedinUrl !== undefined ? (body.linkedinUrl || null) : existing.linkedinUrl,
      };

      const completion = computeWeightedCompletion({
        fullName: existing.user.fullName,
        preferredLocation: nextData.preferredLocation,
        headline: nextData.headline,
        bio: nextData.bio,
        education: nextData.education,
        experience: nextData.experience,
        internships: nextData.internships,
        skillsCount: skillsInput ? skillsInput.length : existing.skills.length,
        projects: nextData.projects,
        certifications: nextData.certifications,
        achievements: nextData.achievements,
        preferredRoles: existing.preferredRoles,
        careerPreferences: existing.careerPreferences,
        resumesCount: existing.resumes.length,
        resumeUrl: existing.resumeUrl,
      });

      return tx.candidateProfile.update({
        where: { id: existing.id },
        data: { ...nextData, profileCompletion: completion.total },
        include: {
          user: { select: { id: true, fullName: true, email: true, avatarUrl: true, isVerified: true } },
          skills: { include: { skill: true } },
          resumes: { where: { deletedAt: null } },
        },
      });
    });

    await logSecurityEvent(req.user.userId, 'PROFILE_UPDATED');
    res.json({ profile: updated });
  } catch (err) {
    console.error('updateMyCandidateProfile error:', err);
    res.status(500).json({ error: 'Failed to update candidate profile' });
  }
}

/* ============================================================
   SCREEN 13 — CAREER PREFERENCES & PRIVACY
   ============================================================ */
export async function getCandidatePreferences(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const blocked = await prisma.blockedCompany.findMany({
    where: { candidateId: profile.id },
    include: { company: { select: { id: true, name: true, location: true, industry: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    preferences: {
      preferredRoles: profile.preferredRoles,
      preferredLocation: profile.preferredLocation,
      remotePreference: profile.remotePreference,
      expectedSalaryMin: profile.expectedSalaryMin,
      expectedSalaryMax: profile.expectedSalaryMax,
      salaryCurrency: profile.salaryCurrency,
      availability: profile.availability,
      visibility: profile.visibility,
      openToWork: profile.openToWork,
      discoveryPaused: profile.discoveryPaused,
      careerPreferences: profile.careerPreferences,
    },
    privacySettings: profile.user.privacySettings,
    blockedCompanies: blocked,
  });
}

export async function updateCandidatePreferences(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const b = req.body || {};
  const minSal = b.expectedSalaryMin !== undefined && b.expectedSalaryMin !== null && b.expectedSalaryMin !== ''
    ? Number(b.expectedSalaryMin)
    : null;
  const maxSal = b.expectedSalaryMax !== undefined && b.expectedSalaryMax !== null && b.expectedSalaryMax !== ''
    ? Number(b.expectedSalaryMax)
    : null;

  if (minSal !== null && maxSal !== null && minSal > maxSal) {
    res.status(400).json({ error: 'Minimum acceptable salary cannot exceed expected salary.' });
    return;
  }

  const discoveryPaused = typeof b.discoveryPaused === 'boolean' ? b.discoveryPaused : profile.discoveryPaused;

  await prisma.$transaction(async (tx) => {
    await tx.candidateProfile.update({
      where: { id: profile.id },
      data: {
        preferredRoles: Array.isArray(b.preferredRoles) ? b.preferredRoles : profile.preferredRoles,
        preferredLocation: b.preferredLocation || profile.preferredLocation,
        remotePreference: b.remotePreference || profile.remotePreference,
        expectedSalaryMin: minSal,
        expectedSalaryMax: maxSal,
        salaryCurrency: b.salaryCurrency || 'INR',
        availability: b.availability || profile.availability,
        visibility: b.visibility || profile.visibility,
        discoveryPaused,
        openToWork: !discoveryPaused,
        careerPreferences: (b.careerPreferences || profile.careerPreferences) as Prisma.InputJsonValue,
      },
    });
    if (b.privacySettings && typeof b.privacySettings === 'object') {
      await tx.user.update({
        where: { id: req.user!.userId },
        data: { privacySettings: b.privacySettings as Prisma.InputJsonValue },
      });
    }
  });

  await logSecurityEvent(req.user.userId, 'CAREER_PREFERENCES_UPDATED', { discoveryPaused });
  res.json({ saved: true, discoveryPaused });
}

/* ============================================================
   SCREEN 14 — RESUME LIBRARY (PRIVATE STORAGE)
   ============================================================ */
export async function listCandidateResumes(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const resumes = await prisma.candidateResume.findMany({
    where: { candidateId: profile.id, deletedAt: null },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      title: true,
      fileName: true,
      mimeType: true,
      sizeBytes: true,
      version: true,
      isPrimary: true,
      visibility: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  res.json({
    resumes,
    links: {
      portfolioUrl: profile.portfolioUrl,
      githubUrl: profile.githubUrl,
      linkedinUrl: profile.linkedinUrl,
    },
  });
}

export async function uploadCandidateResume(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: 'Please select a PDF resume file.' });
    return;
  }
  if (req.file.size > 10 * 1024 * 1024) {
    res.status(400).json({ error: 'PDF file exceeds the 10 MB maximum limit.' });
    return;
  }

  // Validate actual PDF magic bytes (%PDF-)
  const header = req.file.buffer.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    res.status(400).json({ error: 'Invalid PDF file signature. Only valid PDF documents are accepted.' });
    return;
  }

  try {
    ensurePrivateResumeDir();
    const profile = await ensureCandidateProfile(req.user.userId);
    const existingCount = await prisma.candidateResume.count({
      where: { candidateId: profile.id, deletedAt: null },
    });

    const storageKey = `${crypto.randomUUID()}.pdf`;
    fs.writeFileSync(path.join(PRIVATE_RESUME_DIR, storageKey), req.file.buffer);

    const title = String(req.body.title || req.file.originalname.replace(/\.pdf$/i, '')).trim().slice(0, 80);
    const resume = await prisma.candidateResume.create({
      data: {
        candidateId: profile.id,
        title: title || 'Resume',
        fileName: path.basename(req.file.originalname).slice(0, 120),
        mimeType: 'application/pdf',
        sizeBytes: req.file.size,
        version: existingCount + 1,
        isPrimary: existingCount === 0,
        visibility: String(req.body.visibility || 'CONSENT_ONLY'),
        storageKey,
        description: req.body.description ? String(req.body.description).slice(0, 240) : null,
      },
      select: {
        id: true,
        title: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        version: true,
        isPrimary: true,
        visibility: true,
        description: true,
        createdAt: true,
      },
    });

    await logSecurityEvent(req.user.userId, 'RESUME_UPLOADED', { resumeId: resume.id });
    res.status(201).json({ resume });
  } catch (err) {
    console.error('uploadCandidateResume error:', err);
    res.status(500).json({ error: 'Failed to store resume securely.' });
  }
}

export async function updateCandidateResume(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const id = String(req.params.id);
  const resume = await prisma.candidateResume.findFirst({
    where: { id, candidateId: profile.id, deletedAt: null },
  });
  if (!resume) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }

  const { title, isPrimary, visibility } = req.body;
  const updated = await prisma.$transaction(async (tx) => {
    if (isPrimary === true) {
      await tx.candidateResume.updateMany({
        where: { candidateId: profile.id },
        data: { isPrimary: false },
      });
    }
    return tx.candidateResume.update({
      where: { id },
      data: {
        ...(title ? { title: String(title).trim().slice(0, 80) } : {}),
        ...(typeof isPrimary === 'boolean' ? { isPrimary } : {}),
        ...(visibility ? { visibility: String(visibility) } : {}),
      },
      select: {
        id: true,
        title: true,
        fileName: true,
        sizeBytes: true,
        version: true,
        isPrimary: true,
        visibility: true,
        createdAt: true,
      },
    });
  });

  res.json({ resume: updated });
}

export async function downloadCandidateResume(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const id = String(req.params.id);
  const resume = await prisma.candidateResume.findFirst({
    where: { id, candidateId: profile.id, deletedAt: null },
  });
  if (!resume) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  const safePath = path.join(PRIVATE_RESUME_DIR, path.basename(resume.storageKey));
  if (!fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Stored file not available.' });
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${resume.fileName.replace(/["\r\n]/g, '')}"`);
  fs.createReadStream(safePath).pipe(res);
}

export async function deleteCandidateResume(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const id = String(req.params.id);
  const resume = await prisma.candidateResume.findFirst({
    where: { id, candidateId: profile.id, deletedAt: null },
  });
  if (!resume) {
    res.status(404).json({ error: 'Resume not found.' });
    return;
  }
  await prisma.candidateResume.update({
    where: { id },
    data: { deletedAt: new Date(), isPrimary: false },
  });
  const safePath = path.join(PRIVATE_RESUME_DIR, path.basename(resume.storageKey));
  if (fs.existsSync(safePath)) {
    try {
      fs.unlinkSync(safePath);
    } catch {
      // Ignore unlink race
    }
  }
  await logSecurityEvent(req.user.userId, 'RESUME_DELETED', { resumeId: id });
  res.json({ deleted: true });
}

/* ============================================================
   SCREEN 15 — INTERVIEW INVITATIONS
   ============================================================ */
export async function getCandidateInvitations(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const invitations = await prisma.interviewInvitation.findMany({
    where: { candidateId: profile.id },
    select: {
      id: true,
      companyId: true,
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
      updatedAt: true,
      company: { select: { id: true, name: true, location: true, industry: true, isVerified: true } },
      workspace: { select: { id: true, name: true, address: true, city: true } },
      sender: { select: { fullName: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({
    invitations,
    counts: {
      ALL: invitations.length,
      PENDING: invitations.filter((i) => i.status === 'PENDING').length,
      ACCEPTED: invitations.filter((i) => i.status === 'ACCEPTED' || i.status === 'SCHEDULED').length,
      REJECTED: invitations.filter((i) => i.status === 'REJECTED').length,
      RESCHEDULE_REQUESTED: invitations.filter((i) => i.status === 'RESCHEDULE_REQUESTED').length,
      COMPLETED: invitations.filter((i) => i.status === 'COMPLETED').length,
    },
  });
}

/* ============================================================
   SCREEN 16 — CAREER ACTIVITY TIMELINE
   ============================================================ */
export async function getCandidateActivity(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const [invitations, views, securityEvents, resumes] = await Promise.all([
    prisma.interviewInvitation.findMany({
      where: { candidateId: profile.id },
      select: { id: true, roleTitle: true, status: true, updatedAt: true, createdAt: true, company: { select: { name: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 25,
    }),
    prisma.candidateProfileView.findMany({
      where: { candidateId: profile.id },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
    prisma.securityEvent.findMany({
      where: {
        userId: req.user.userId,
        eventType: { in: ['PROFILE_UPDATED', 'CAREER_PREFERENCES_UPDATED', 'RESUME_UPLOADED', 'RESUME_DELETED', 'PRIVACY_UPDATED'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
    prisma.candidateResume.findMany({
      where: { candidateId: profile.id, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, title: true, version: true, createdAt: true },
    }),
  ]);

  const timeline = [
    ...invitations.map((i) => ({
      id: `inv-${i.id}`,
      category: 'INTERVIEW',
      title: `${i.roleTitle} — ${i.company.name}`,
      detail: `Current status: ${i.status.replace(/_/g, ' ')}`,
      timestamp: i.updatedAt,
      link: '/candidate/invitations',
    })),
    ...views.map((v) => ({
      id: `view-${v.id}`,
      category: 'VISIBILITY',
      title:
        v.eventType === 'SHORTLIST_ADDED'
          ? 'Added to verified employer shortlist'
          : v.eventType === 'SEARCH_APPEARANCE'
            ? 'Appeared in recruiter search'
            : 'Profile viewed by verified employer',
      detail: 'Employer details kept confidential until invitation.',
      timestamp: v.createdAt,
      link: '/candidate/preferences',
    })),
    ...resumes.map((r) => ({
      id: `res-${r.id}`,
      category: 'DOCUMENT',
      title: `Uploaded ${r.title} (v${r.version})`,
      detail: 'Stored privately in your resume library.',
      timestamp: r.createdAt,
      link: '/candidate/resume',
    })),
    ...securityEvents.map((s) => ({
      id: `sec-${s.id}`,
      category: 'PROFILE',
      title: s.eventType.replace(/_/g, ' '),
      detail: 'Recorded in your account history.',
      timestamp: s.createdAt,
      link: '/candidate/profile',
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  res.json({ timeline });
}

/* ============================================================
   SCREEN 17 — MESSAGES & DISCOVER CONVERSATIONS
   ============================================================ */
export async function getCandidateConversations(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profile = await ensureCandidateProfile(req.user.userId);
  const invitations = await prisma.interviewInvitation.findMany({
    where: { candidateId: profile.id },
    include: {
      company: { select: { id: true, name: true, location: true, isVerified: true } },
      sender: { select: { id: true, fullName: true } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const conversations = invitations.map((inv) => ({
    invitationId: inv.id,
    roleTitle: inv.roleTitle,
    status: inv.status,
    company: inv.company,
    recruiterName: inv.sender.fullName,
    lastMessage: inv.messages[0]
      ? { body: inv.messages[0].body, createdAt: inv.messages[0].createdAt, isMine: inv.messages[0].senderId === req.user!.userId }
      : { body: inv.message, createdAt: inv.createdAt, isMine: false },
  }));

  res.json({ conversations });
}
