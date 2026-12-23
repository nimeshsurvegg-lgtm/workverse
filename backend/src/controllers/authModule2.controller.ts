import crypto from 'crypto';
import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { JourneyStatus, Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import {
  generateBase32Secret,
  generateRecoveryCodes,
  generateSixDigitOtp,
  hmacOtp,
  logSecurityEvent,
  maskDestination,
  normalizePhone,
  parseCookies,
  safeEqualHex,
  scorePasswordStrength,
  sha256,
  verifyTotpCode,
} from '../utils/authSecurity';

const JOURNEY_TOTAL_STEPS: Record<string, number> = {
  CANDIDATE: 5,
  EMPLOYER: 4,
  WORKSPACE_CUSTOMER: 3,
  WORKSPACE_PROVIDER: 4,
  COMPANY: 4,
};

const PRIVILEGED_JOURNEYS = new Set(['EMPLOYER', 'WORKSPACE_PROVIDER', 'COMPANY']);

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

/* ============================================================
   SESSIONS (Screen 05 & 10)
   ============================================================ */

export async function logout(req: AuthRequest, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = bearerToken || cookies.wv_session;

    if (rawToken) {
      await prisma.userSession.updateMany({
        where: { tokenHash: sha256(rawToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    if (req.user) {
      await logSecurityEvent(req.user.userId, 'LOGOUT');
    }
    res.clearCookie('wv_session', { path: '/' });
    res.json({ loggedOut: true });
  } catch {
    res.status(500).json({ error: 'Failed to sign out' });
  }
}

export async function logoutAll(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  await prisma.userSession.updateMany({
    where: { userId: req.user.userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await logSecurityEvent(req.user.userId, 'SESSION_REVOKED_ALL');
  res.clearCookie('wv_session', { path: '/' });
  res.json({ revokedAll: true });
}

export async function listSessions(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const cookies = parseCookies(req.headers.cookie);
  const currentHash = bearerToken || cookies.wv_session ? sha256((bearerToken || cookies.wv_session)!) : null;

  const sessions = await prisma.userSession.findMany({
    where: { userId: req.user.userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastActivityAt: 'desc' },
    select: {
      id: true,
      tokenHash: true,
      deviceLabel: true,
      remembered: true,
      createdAt: true,
      lastActivityAt: true,
      expiresAt: true,
    },
  });

  res.json({
    sessions: sessions.map(({ tokenHash, ...s }) => ({
      ...s,
      isCurrent: currentHash ? tokenHash === currentHash : false,
    })),
  });
}

export async function revokeSession(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const sessionId = String(req.params.id);
  const existing = await prisma.userSession.findFirst({
    where: { id: sessionId, userId: req.user.userId },
  });
  if (!existing) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }
  await prisma.userSession.update({
    where: { id: sessionId },
    data: { revokedAt: new Date() },
  });
  await logSecurityEvent(req.user.userId, 'SESSION_REVOKED', { sessionId });
  res.json({ revoked: true, sessionId });
}

/* ============================================================
   OTP VERIFICATION (Screen 07)
   ============================================================ */

export async function getVerificationStatus(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      email: true,
      phone: true,
      emailVerifiedAt: true,
      phoneVerifiedAt: true,
      isVerified: true,
    },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const activeChallenges = await prisma.verificationChallenge.findMany({
    where: { userId: req.user.userId, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      destinationType: true,
      destinationMasked: true,
      expiresAt: true,
      resendAfter: true,
      attempts: true,
      maxAttempts: true,
    },
  });

  res.json({
    emailMasked: maskDestination(user.email, 'EMAIL'),
    emailVerified: Boolean(user.emailVerifiedAt || user.isVerified),
    emailVerifiedAt: user.emailVerifiedAt,
    phoneMasked: user.phone ? maskDestination(user.phone, 'PHONE') : null,
    phonePresent: Boolean(user.phone),
    phoneVerified: Boolean(user.phoneVerifiedAt),
    phoneVerifiedAt: user.phoneVerifiedAt,
    mockMode: process.env.NODE_ENV !== 'production',
    activeChallenges,
  });
}

export async function requestOtp(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const destinationType = req.body.destinationType as 'EMAIL' | 'PHONE';
  const rawPhone = req.body.phone as string | undefined;
  const countryCode = (req.body.countryCode as string | undefined) || '+91';

  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  let destination = '';
  if (destinationType === 'EMAIL') {
    destination = user.email;
  } else {
    const normalized = rawPhone ? normalizePhone(rawPhone, countryCode) : user.phone;
    if (!normalized) {
      res.status(400).json({ error: 'Provide a valid mobile number with country code (e.g. +919820012345).' });
      return;
    }
    if (normalized !== user.phone) {
      const taken = await prisma.user.findFirst({
        where: { phone: normalized, id: { not: user.id } },
        select: { id: true },
      });
      if (taken) {
        res.status(409).json({ error: 'Unable to use this mobile number. Please check or try another.' });
        return;
      }
      await prisma.user.update({ where: { id: user.id }, data: { phone: normalized } });
    }
    destination = normalized;
  }

  // Enforce resend cooldown
  const latest = await prisma.verificationChallenge.findFirst({
    where: { userId: user.id, destinationType, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (latest && latest.resendAfter > new Date()) {
    const waitSeconds = Math.ceil((latest.resendAfter.getTime() - Date.now()) / 1000);
    res.status(429).json({
      error: `Please wait ${waitSeconds}s before requesting a new code.`,
      retryAfterSeconds: waitSeconds,
    });
    return;
  }

  // Invalidate prior active challenges for this destination
  await prisma.verificationChallenge.updateMany({
    where: { userId: user.id, destinationType, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  const code = generateSixDigitOtp();
  const expiryMinutes = Number(process.env.OTP_EXPIRY_MINUTES || 5);
  const cooldownSeconds = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 30);
  const challengeId = crypto.randomUUID();
  const destinationHash = sha256(destination);
  const challengeHash = hmacOtp(`${user.id}:${destinationType}:${challengeId}`, code);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
  const resendAfter = new Date(Date.now() + cooldownSeconds * 1000);

  await prisma.verificationChallenge.create({
    data: {
      id: challengeId,
      userId: user.id,
      destinationType,
      destinationMasked: maskDestination(destination, destinationType),
      destinationHash,
      challengeHash,
      purpose: 'ACCOUNT_VERIFY',
      expiresAt,
      resendAfter,
    },
  });

  await logSecurityEvent(user.id, 'OTP_REQUESTED', { destinationType });

  const isDev = process.env.NODE_ENV !== 'production';
  res.status(201).json({
    challengeId,
    destinationType,
    destinationMasked: maskDestination(destination, destinationType),
    expiresAt,
    resendAfter,
    mockMode: isDev,
    // Strictly never returned in production
    devMockCode: isDev ? code : undefined,
    message: isDev
      ? 'Development mock OTP generated. Configure SMTP/SMS provider for live delivery.'
      : 'Verification code dispatched.',
  });
}

export async function confirmOtp(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const destinationType = req.body.destinationType as 'EMAIL' | 'PHONE';
  const code = String(req.body.code || '').trim();

  if (!/^\d{6}$/.test(code)) {
    res.status(400).json({ error: 'Enter the 6-digit verification code.' });
    return;
  }

  const challenge = await prisma.verificationChallenge.findFirst({
    where: { userId: req.user.userId, destinationType, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  if (!challenge) {
    res.status(400).json({ error: 'No active verification code found. Please request a new code.' });
    return;
  }
  if (challenge.expiresAt < new Date()) {
    await prisma.verificationChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });
    res.status(400).json({ error: 'Verification code expired. Please request a new code.' });
    return;
  }
  if (challenge.attempts >= challenge.maxAttempts) {
    await prisma.verificationChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });
    res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
    return;
  }

  const expectedHash = hmacOtp(`${req.user.userId}:${destinationType}:${challenge.id}`, code);
  if (!safeEqualHex(challenge.challengeHash, expectedHash)) {
    await prisma.verificationChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    res.status(400).json({
      error: `Incorrect code. ${Math.max(0, challenge.maxAttempts - (challenge.attempts + 1))} attempts remaining.`,
    });
    return;
  }

  // Atomic consumption inside transaction
  const updated = await prisma.$transaction(async (tx) => {
    const consume = await tx.verificationChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (consume.count !== 1) return null;

    if (destinationType === 'EMAIL') {
      return tx.user.update({
        where: { id: req.user!.userId },
        data: { emailVerifiedAt: new Date(), isVerified: true },
        select: { emailVerifiedAt: true, phoneVerifiedAt: true, isVerified: true },
      });
    }
    return tx.user.update({
      where: { id: req.user!.userId },
      data: { phoneVerifiedAt: new Date() },
      select: { emailVerifiedAt: true, phoneVerifiedAt: true, isVerified: true },
    });
  });

  if (!updated) {
    res.status(409).json({ error: 'Verification code already used.' });
    return;
  }

  await logSecurityEvent(req.user.userId, `${destinationType}_VERIFIED`);
  res.json({ verified: true, destinationType, ...updated });
}

/* ============================================================
   MULTI-ROLE ONBOARDING ENGINE (Screen 08)
   ============================================================ */

export async function getOnboarding(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const [progress, roleGrants, user] = await Promise.all([
    prisma.onboardingProgress.findMany({ where: { userId: req.user.userId } }),
    prisma.userRoleGrant.findMany({ where: { userId: req.user.userId } }),
    prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { role: true, isVerified: true, emailVerifiedAt: true, phoneVerifiedAt: true },
    }),
  ]);

  res.json({ progress, roleGrants, user });
}

export async function saveOnboardingStep(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const journeyType = String(req.params.journeyType).toUpperCase();
  if (!JOURNEY_TOTAL_STEPS[journeyType]) {
    res.status(400).json({ error: 'Invalid onboarding journey type.' });
    return;
  }
  const totalSteps = JOURNEY_TOTAL_STEPS[journeyType];
  const currentStep = Math.min(Math.max(Number(req.body.currentStep || 1), 1), totalSteps);
  const completionPercentage = Math.min(100, Math.round((currentStep / totalSteps) * 100));
  const draftData = (req.body.draftData || {}) as Prisma.InputJsonValue;

  const saved = await prisma.onboardingProgress.upsert({
    where: { userId_journeyType: { userId: req.user.userId, journeyType } },
    create: {
      userId: req.user.userId,
      journeyType,
      currentStep,
      totalSteps,
      completionPercentage,
      status: JourneyStatus.IN_PROGRESS,
      draftData,
    },
    update: {
      currentStep,
      totalSteps,
      completionPercentage,
      draftData,
      status: JourneyStatus.IN_PROGRESS,
    },
  });

  const grantRole = journeyType === 'EMPLOYER' ? 'RECRUITER' : journeyType === 'COMPANY' ? 'COMPANY_ADMIN' : journeyType;
  await prisma.userRoleGrant.upsert({
    where: { userId_role: { userId: req.user.userId, role: grantRole } },
    create: { userId: req.user.userId, role: grantRole, status: JourneyStatus.IN_PROGRESS },
    update: { status: JourneyStatus.IN_PROGRESS },
  });

  res.json({ progress: saved });
}

export async function submitOnboarding(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const journeyType = String(req.params.journeyType).toUpperCase();
  if (!JOURNEY_TOTAL_STEPS[journeyType]) {
    res.status(400).json({ error: 'Invalid onboarding journey type.' });
    return;
  }

  const record = await prisma.onboardingProgress.findUnique({
    where: { userId_journeyType: { userId: req.user.userId, journeyType } },
  });
  const draft = ((req.body.draftData || record?.draftData || {}) as Record<string, unknown>);
  const isPrivileged = PRIVILEGED_JOURNEYS.has(journeyType);
  const nextStatus = isPrivileged ? JourneyStatus.PENDING_VERIFICATION : JourneyStatus.APPROVED;
  const grantRole = journeyType === 'EMPLOYER' ? 'RECRUITER' : journeyType === 'COMPANY' ? 'COMPANY_ADMIN' : journeyType;

  await prisma.$transaction(async (tx) => {
    await tx.onboardingProgress.upsert({
      where: { userId_journeyType: { userId: req.user!.userId, journeyType } },
      create: {
        userId: req.user!.userId,
        journeyType,
        currentStep: JOURNEY_TOTAL_STEPS[journeyType],
        totalSteps: JOURNEY_TOTAL_STEPS[journeyType],
        completionPercentage: 100,
        status: nextStatus,
        draftData: draft as Prisma.InputJsonValue,
      },
      update: {
        currentStep: JOURNEY_TOTAL_STEPS[journeyType],
        completionPercentage: 100,
        status: nextStatus,
        draftData: draft as Prisma.InputJsonValue,
      },
    });

    await tx.userRoleGrant.upsert({
      where: { userId_role: { userId: req.user!.userId, role: grantRole } },
      create: {
        userId: req.user!.userId,
        role: grantRole,
        status: nextStatus,
        approvedAt: isPrivileged ? null : new Date(),
      },
      update: {
        status: nextStatus,
        approvedAt: isPrivileged ? null : new Date(),
      },
    });

    if (journeyType === 'CANDIDATE') {
      const headline = String(draft.headline || 'Open to New Opportunities');
      const preferredLocation = String(draft.preferredLocation || 'Mumbai');
      const bio = String(draft.bio || 'Building my career on WORKVERSE.');
      const yearsExperience = Number(draft.yearsExperience || 0);
      const expectedSalaryMin = draft.expectedSalaryMin ? Number(draft.expectedSalaryMin) : null;
      const expectedSalaryMax = draft.expectedSalaryMax ? Number(draft.expectedSalaryMax) : null;
      const visibility =
        draft.visibility === 'PRIVATE' || draft.visibility === 'COMPANIES_ONLY' || draft.visibility === 'PUBLIC'
          ? draft.visibility
          : 'COMPANIES_ONLY';

      await tx.candidateProfile.upsert({
        where: { userId: req.user!.userId },
        create: {
          userId: req.user!.userId,
          headline,
          bio,
          yearsExperience,
          preferredLocation,
          expectedSalaryMin,
          expectedSalaryMax,
          availability: String(draft.availability || 'IMMEDIATE'),
          visibility,
          profileCompletion: 75,
        },
        update: {
          headline,
          bio,
          yearsExperience,
          preferredLocation,
          expectedSalaryMin,
          expectedSalaryMax,
          availability: String(draft.availability || 'IMMEDIATE'),
          visibility,
          profileCompletion: 80,
        },
      });
    }

    if (journeyType === 'COMPANY' || journeyType === 'EMPLOYER') {
      const companyName = String(draft.companyName || '').trim();
      if (companyName) {
        const existingMember = await tx.companyMember.findFirst({
          where: { userId: req.user!.userId },
        });
        if (!existingMember) {
          const company = await tx.company.create({
            data: {
              name: companyName,
              slug: slugify(companyName),
              industry: String(draft.industry || 'Technology'),
              location: String(draft.location || 'Mumbai'),
              description: String(draft.description || 'Pending verification on WORKVERSE.'),
              isVerified: false,
            },
          });
          await tx.companyMember.create({
            data: {
              companyId: company.id,
              userId: req.user!.userId,
              title: String(draft.designation || 'Representative'),
              isOwner: journeyType === 'COMPANY',
            },
          });
        }
      }
    }
  });

  await logSecurityEvent(req.user.userId, 'ONBOARDING_SUBMITTED', { journeyType, status: nextStatus });

  res.json({
    journeyType,
    status: nextStatus,
    message: isPrivileged
      ? 'Submitted for verification. Privileged permissions activate only after review.'
      : 'Onboarding complete! Your experience is now active.',
  });
}

/* ============================================================
   ACCOUNT & CONTEXT SWITCHING (Screen 09)
   ============================================================ */

export async function getAccountContext(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      activeContext: true,
      activeCompanyId: true,
      isVerified: true,
      companyMemberships: {
        include: { company: { select: { id: true, name: true, location: true, isVerified: true } } },
      },
      roleGrants: true,
      ownedWorkspaces: {
        select: { id: true, name: true, city: true, isVerified: true },
      },
    },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const grantMap = new Map(user.roleGrants.map((g) => [g.role, g.status]));

  // Derive authorized contexts strictly from backend state
  const contexts = [
    {
      key: 'CANDIDATE',
      label: 'Candidate / Professional',
      marketplace: 'Reverse Recruitment',
      status: grantMap.get('CANDIDATE') || (user.role === 'CANDIDATE' ? 'APPROVED' : 'AVAILABLE'),
      authorized: true,
    },
    {
      key: 'WORKSPACE_CUSTOMER',
      label: 'Workspace Customer',
      marketplace: 'DeskShare',
      status: grantMap.get('WORKSPACE_CUSTOMER') || 'APPROVED',
      authorized: true,
    },
    {
      key: 'RECRUITER',
      label: 'Employer / Recruiter',
      marketplace: 'Reverse Recruitment',
      status:
        user.role === 'COMPANY' || user.companyMemberships.length > 0
          ? grantMap.get('RECRUITER') || 'APPROVED'
          : grantMap.get('RECRUITER') || 'NOT_STARTED',
      authorized: user.role === 'COMPANY' || user.companyMemberships.some((m) => m.company.isVerified) || grantMap.get('RECRUITER') === 'APPROVED',
    },
    {
      key: 'WORKSPACE_PROVIDER',
      label: 'Workspace Provider',
      marketplace: 'DeskShare',
      status:
        user.role === 'PROVIDER' || user.ownedWorkspaces.length > 0
          ? grantMap.get('WORKSPACE_PROVIDER') || 'APPROVED'
          : grantMap.get('WORKSPACE_PROVIDER') || 'NOT_STARTED',
      authorized: user.role === 'PROVIDER' || grantMap.get('WORKSPACE_PROVIDER') === 'APPROVED',
    },
  ];

  if (user.role === 'ADMIN') {
    contexts.push({
      key: 'ADMIN',
      label: 'Platform Administrator',
      marketplace: 'Governance',
      status: 'APPROVED',
      authorized: true,
    });
  }

  res.json({
    activeContext: user.activeContext,
    activeCompanyId: user.activeCompanyId,
    contexts,
    companies: user.companyMemberships.map((m) => ({
      id: m.company.id,
      name: m.company.name,
      location: m.company.location,
      isVerified: m.company.isVerified,
      title: m.title,
      isOwner: m.isOwner,
    })),
    providers: user.ownedWorkspaces,
  });
}

export async function switchAccountContext(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const targetContext = String(req.body.context || '').toUpperCase();
  const targetCompanyId = req.body.companyId ? String(req.body.companyId) : null;

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    include: { companyMemberships: { include: { company: true } }, roleGrants: true },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  if (targetContext === 'ADMIN' && user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Platform Administrator access cannot be self-selected.' });
    return;
  }

  const grantMap = new Map(user.roleGrants.map((g) => [g.role, g.status]));
  if (targetContext === 'RECRUITER') {
    const allowed =
      user.role === 'COMPANY' ||
      user.companyMemberships.some((m) => m.company.isVerified) ||
      grantMap.get('RECRUITER') === 'APPROVED';
    if (!allowed) {
      res.status(403).json({ error: 'Recruiter access requires approved company membership.' });
      return;
    }
  }
  if (targetContext === 'WORKSPACE_PROVIDER') {
    const allowed = user.role === 'PROVIDER' || grantMap.get('WORKSPACE_PROVIDER') === 'APPROVED';
    if (!allowed) {
      res.status(403).json({ error: 'Provider access requires approved provider verification.' });
      return;
    }
  }
  if (targetCompanyId) {
    const member = user.companyMemberships.find((m) => m.companyId === targetCompanyId);
    if (!member) {
      res.status(403).json({ error: 'You are not an authorised member of that company.' });
      return;
    }
  }

  const allowedContexts = new Set(['CANDIDATE', 'WORKSPACE_CUSTOMER', 'RECRUITER', 'WORKSPACE_PROVIDER', 'ADMIN']);
  if (!allowedContexts.has(targetContext)) {
    res.status(400).json({ error: 'Invalid account context.' });
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { activeContext: targetContext, activeCompanyId: targetCompanyId },
  });
  await logSecurityEvent(user.id, 'CONTEXT_SWITCHED', { targetContext });

  res.json({ activeContext: targetContext, activeCompanyId: targetCompanyId });
}

/* ============================================================
   PRIVACY, PASSWORD, MFA & SECURITY HISTORY (Screen 10)
   ============================================================ */

export async function getPrivacySettings(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      privacySettings: true,
      notifyEmail: true,
      notifyInApp: true,
      mfaEnabled: true,
      deactivationRequestedAt: true,
      deletionRequestedAt: true,
      candidateProfile: { select: { visibility: true, openToWork: true } },
    },
  });
  res.json({ settings: user });
}

export async function updatePrivacySettings(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const { discoverable, showEmail, showPhone, showResume, showSalary, candidateVisibility } = req.body;
  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: { privacySettings: true },
  });
  const current = (user?.privacySettings || {}) as Record<string, boolean>;
  const next = {
    discoverable: typeof discoverable === 'boolean' ? discoverable : (current.discoverable ?? true),
    showEmail: typeof showEmail === 'boolean' ? showEmail : (current.showEmail ?? false),
    showPhone: typeof showPhone === 'boolean' ? showPhone : (current.showPhone ?? false),
    showResume: typeof showResume === 'boolean' ? showResume : (current.showResume ?? true),
    showSalary: typeof showSalary === 'boolean' ? showSalary : (current.showSalary ?? true),
  };

  await prisma.user.update({
    where: { id: req.user.userId },
    data: { privacySettings: next },
  });

  if (candidateVisibility === 'PUBLIC' || candidateVisibility === 'COMPANIES_ONLY' || candidateVisibility === 'PRIVATE') {
    await prisma.candidateProfile.updateMany({
      where: { userId: req.user.userId },
      data: { visibility: candidateVisibility },
    });
  }

  await logSecurityEvent(req.user.userId, 'PRIVACY_UPDATED');
  res.json({ privacySettings: next });
}

export async function changePassword(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  const strength = scorePasswordStrength(newPassword);

  if (newPassword.length < 8 || strength.isCommon) {
    res.status(400).json({ error: 'Choose a stronger password (min 8 chars, avoid common passwords).' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
    // Revoke other sessions after password change
    const authHeader = req.headers.authorization;
    const currentToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    await tx.userSession.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
        ...(currentToken ? { tokenHash: { not: sha256(currentToken) } } : {}),
      },
      data: { revokedAt: new Date() },
    });
  });

  await logSecurityEvent(user.id, 'PASSWORD_CHANGED');
  res.json({ changed: true, message: 'Password updated and other active sessions revoked.' });
}

export async function startMfaSetup(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const secret = generateBase32Secret();
  await prisma.user.update({
    where: { id: req.user.userId },
    data: { mfaSecretEnc: secret },
  });
  const issuer = 'WORKVERSE';
  const otpauthUrl = `otpauth://totp/${issuer}:${encodeURIComponent(req.user.email)}?secret=${secret}&issuer=${issuer}`;
  res.json({ secret, otpauthUrl });
}

export async function confirmMfaSetup(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const code = String(req.body.code || '').trim();
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  if (!user?.mfaSecretEnc) {
    res.status(400).json({ error: 'Start MFA enrollment first.' });
    return;
  }
  if (!verifyTotpCode(user.mfaSecretEnc, code)) {
    res.status(400).json({ error: 'Invalid authenticator code. Please try again.' });
    return;
  }
  const recoveryCodes = generateRecoveryCodes(6);
  await prisma.user.update({
    where: { id: user.id },
    data: { mfaEnabled: true },
  });
  await logSecurityEvent(user.id, 'MFA_ENABLED');
  res.json({ mfaEnabled: true, recoveryCodes });
}

export async function disableMfa(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const password = String(req.body.password || '');
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(400).json({ error: 'Confirm your current password to disable MFA.' });
    return;
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { mfaEnabled: false, mfaSecretEnc: null },
  });
  await logSecurityEvent(user.id, 'MFA_DISABLED');
  res.json({ mfaEnabled: false });
}

export async function getSecurityEvents(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const events = await prisma.securityEvent.findMany({
    where: { userId: req.user.userId },
    orderBy: { createdAt: 'desc' },
    take: 30,
    select: { id: true, eventType: true, metadata: true, createdAt: true },
  });
  res.json({ events });
}

export async function requestDeletion(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const mode = req.body.mode === 'DEACTIVATE' ? 'DEACTIVATE' : 'DELETE';
  const now = new Date();
  await prisma.user.update({
    where: { id: req.user.userId },
    data: mode === 'DEACTIVATE' ? { deactivationRequestedAt: now } : { deletionRequestedAt: now },
  });
  await logSecurityEvent(req.user.userId, mode === 'DEACTIVATE' ? 'DEACTIVATION_REQUESTED' : 'DELETION_REQUESTED');
  res.json({
    requested: true,
    mode,
    requestedAt: now,
    message:
      mode === 'DEACTIVATE'
        ? 'Deactivation request recorded. You can cancel anytime before completion.'
        : 'Deletion request recorded. Financial, booking, and audit records may be retained as legally required.',
  });
}

export async function cancelDeletionRequest(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  await prisma.user.update({
    where: { id: req.user.userId },
    data: { deactivationRequestedAt: null, deletionRequestedAt: null },
  });
  await logSecurityEvent(req.user.userId, 'DELETION_CANCELLED');
  res.json({ cancelled: true });
}
