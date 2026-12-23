import crypto from 'crypto';
import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { JourneyStatus } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { signToken } from '../utils/jwt';
import { AuthRequest } from '../middleware/auth';
import {
  deriveDeviceLabel,
  logSecurityEvent,
  normalizeEmail,
  normalizePhone,
  scorePasswordStrength,
  sha256,
} from '../utils/authSecurity';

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

function setSessionCookie(res: Response, token: string, remembered: boolean): void {
  const maxAgeMs = (remembered ? 30 : 7) * 24 * 60 * 60 * 1000;
  res.cookie('wv_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeMs,
  });
}

export async function register(req: AuthRequest, res: Response): Promise<void> {
  try {
    const {
      email,
      password,
      fullName,
      phone,
      countryCode = '+91',
      role,
      companyName,
      industry,
      location,
      termsAccepted = true,
      privacyAccepted = true,
      marketingOptIn = false,
      interests = [],
    } = req.body;

    if (!termsAccepted || !privacyAccepted) {
      res.status(400).json({ error: 'Please accept the Terms and Privacy Policy to continue.' });
      return;
    }

    const strength = scorePasswordStrength(password);
    if (strength.isCommon) {
      res.status(400).json({ error: 'This password is too common. Please choose a stronger password.' });
      return;
    }

    const normalizedEmail = normalizeEmail(email);
    const normalizedPhone = phone ? normalizePhone(phone, countryCode) : null;
    if (phone && !normalizedPhone) {
      res.status(400).json({ error: 'Please enter a valid mobile number with country code.' });
      return;
    }

    const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingEmail) {
      res.status(409).json({ error: 'Unable to create account with those details. Try signing in or resetting your password.' });
      return;
    }
    if (normalizedPhone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
      if (existingPhone) {
        res.status(409).json({ error: 'Unable to create account with those details. Try signing in or resetting your password.' });
        return;
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: normalizedEmail,
          phone: normalizedPhone,
          passwordHash,
          fullName: fullName.trim(),
          role,
          isVerified: false,
          activeContext: role === 'COMPANY' ? 'CANDIDATE' : role === 'PROVIDER' ? 'WORKSPACE_CUSTOMER' : 'CANDIDATE',
        },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          role: true,
          avatarUrl: true,
          isVerified: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          activeContext: true,
          createdAt: true,
        },
      });

      // Record explicit consents (separate mandatory vs optional marketing)
      await tx.userConsent.createMany({
        data: [
          { userId: created.id, consentType: 'TERMS', policyVersion: 'v1.0', source: 'REGISTRATION' },
          { userId: created.id, consentType: 'PRIVACY', policyVersion: 'v1.0', source: 'REGISTRATION' },
          ...(marketingOptIn
            ? [{ userId: created.id, consentType: 'MARKETING', policyVersion: 'v1.0', source: 'REGISTRATION' }]
            : []),
        ],
      });

      // Default safe customer access (never auto-approve privileged admin/provider/employer without verification)
      await tx.userRoleGrant.createMany({
        data: [
          { userId: created.id, role: 'CANDIDATE', status: JourneyStatus.APPROVED, approvedAt: new Date() },
          { userId: created.id, role: 'WORKSPACE_CUSTOMER', status: JourneyStatus.APPROVED, approvedAt: new Date() },
          ...(role === 'COMPANY'
            ? [{ userId: created.id, role: 'RECRUITER', status: JourneyStatus.PENDING_VERIFICATION }]
            : []),
          ...(role === 'PROVIDER'
            ? [{ userId: created.id, role: 'WORKSPACE_PROVIDER', status: JourneyStatus.PENDING_VERIFICATION }]
            : []),
        ],
      });

      // Initialize onboarding progress based on selected interests
      const journeyMap: Record<string, string> = {
        opportunities: 'CANDIDATE',
        hire: 'EMPLOYER',
        find_workspace: 'WORKSPACE_CUSTOMER',
        list_workspace: 'WORKSPACE_PROVIDER',
        company_ops: 'COMPANY',
      };
      const initialJourneys = new Set<string>(
        (Array.isArray(interests) ? interests : [])
          .map((i: string) => journeyMap[i])
          .filter(Boolean)
      );
      if (initialJourneys.size === 0) {
        initialJourneys.add(role === 'COMPANY' ? 'EMPLOYER' : role === 'PROVIDER' ? 'WORKSPACE_PROVIDER' : 'CANDIDATE');
      }
      for (const j of initialJourneys) {
        await tx.onboardingProgress.create({
          data: {
            userId: created.id,
            journeyType: j,
            currentStep: 1,
            totalSteps: j === 'CANDIDATE' ? 5 : j === 'WORKSPACE_CUSTOMER' ? 3 : 4,
            completionPercentage: 0,
            status: JourneyStatus.NOT_STARTED,
            draftData: {},
          },
        });
      }

      if (role === 'COMPANY') {
        const company = await tx.company.create({
          data: {
            name: companyName || `${fullName}'s Company`,
            slug: slugify(companyName || fullName),
            industry: industry || 'Technology',
            location: location || 'Mumbai',
            description: 'Team hiring talent and sharing workspace on WORKVERSE.',
            isVerified: false,
          },
        });
        await tx.companyMember.create({
          data: {
            companyId: company.id,
            userId: created.id,
            title: 'Founder / Recruiter',
            isOwner: true,
          },
        });
      }

      if (role === 'CANDIDATE') {
        await tx.candidateProfile.create({
          data: {
            userId: created.id,
            headline: 'Open to New Opportunities',
            bio: 'Exploring reverse recruitment and flexible workspaces on WORKVERSE.',
            preferredLocation: location || 'Mumbai',
            visibility: 'COMPANIES_ONLY',
          },
        });
      }

      return created;
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    await prisma.userSession.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        deviceLabel: deriveDeviceLabel(req.headers['user-agent']),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    setSessionCookie(res, token, false);
    await logSecurityEvent(user.id, 'REGISTER_SUCCESS');

    res.status(201).json({ user, token });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

export async function login(req: AuthRequest, res: Response): Promise<void> {
  try {
    const rawIdentifier = String(req.body.identifier || req.body.email || '').trim();
    const password = String(req.body.password || '');
    const rememberDevice = Boolean(req.body.rememberDevice);

    const isEmail = rawIdentifier.includes('@');
    const whereClause = isEmail
      ? { email: normalizeEmail(rawIdentifier) }
      : { phone: normalizePhone(rawIdentifier, '+91') || '__invalid__' };

    const user = await prisma.user.findUnique({
      where: whereClause,
      include: {
        companyMemberships: { include: { company: true } },
        candidateProfile: { select: { id: true, headline: true, visibility: true } },
        roleGrants: true,
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      if (user) {
        await logSecurityEvent(user.id, 'LOGIN_FAILED');
      }
      // Generic non-enumerating error message
      res.status(401).json({ error: 'Unable to sign in with those details.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Your account has been deactivated. Contact support.' });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const ttlDays = rememberDevice ? 30 : 7;
    await prisma.userSession.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        deviceLabel: deriveDeviceLabel(req.headers['user-agent']),
        userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
        remembered: rememberDevice,
        expiresAt: new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000),
      },
    });
    setSessionCookie(res, token, rememberDevice);
    await logSecurityEvent(user.id, 'LOGIN_SUCCESS', { remembered: rememberDevice });

    const { passwordHash: _pw, resetToken: _rt, resetExpires: _re, mfaSecretEnc: _mfa, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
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
        activeCompanyId: true,
        privacySettings: true,
        deactivationRequestedAt: true,
        deletionRequestedAt: true,
        notifyEmail: true,
        notifyInApp: true,
        createdAt: true,
        candidateProfile: {
          include: { skills: { include: { skill: true } } },
        },
        companyMemberships: {
          include: { company: true },
        },
        roleGrants: true,
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
}

export async function uploadImage(req: AuthRequest, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: 'No image file provided' });
    return;
  }
  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({ url });
}

export async function requestPasswordReset(req: AuthRequest, res: Response): Promise<void> {
  try {
    const email = normalizeEmail(String(req.body.email));
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.json({ message: 'If an account exists, a reset token has been generated.' });
      return;
    }
    const rawToken = `wv-rst-${crypto.randomBytes(16).toString('hex')}`;
    const hashedToken = sha256(rawToken);
    const resetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: hashedToken, resetExpires },
    });
    await logSecurityEvent(user.id, 'PASSWORD_RESET_REQUESTED');
    res.json({
      message: 'Password reset token generated (demo mode).',
      demoResetToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
    });
  } catch {
    res.status(500).json({ error: 'Failed to initiate password reset' });
  }
}

export async function resetPassword(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { token, newPassword } = req.body;
    const hashedToken = sha256(String(token));
    const user = await prisma.user.findFirst({
      where: {
        resetToken: hashedToken,
        resetExpires: { gt: new Date() },
      },
    });
    if (!user) {
      res.status(400).json({ error: 'Invalid or expired reset token' });
      return;
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash, resetToken: null, resetExpires: null },
      });
      await tx.userSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
    await logSecurityEvent(user.id, 'PASSWORD_RESET_COMPLETED');
    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch {
    res.status(500).json({ error: 'Failed to reset password' });
  }
}

export async function verifyEmail(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  await prisma.user.update({
    where: { id: req.user.userId },
    data: { isVerified: true, emailVerifiedAt: new Date() },
  });
  await logSecurityEvent(req.user.userId, 'EMAIL_VERIFIED');
  res.json({ verified: true });
}

export async function updatePreferences(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const updated = await prisma.user.update({
    where: { id: req.user.userId },
    data: req.body,
    select: { id: true, fullName: true, notifyEmail: true, notifyInApp: true, isVerified: true },
  });
  res.json({ user: updated });
}

export async function deleteMyAccount(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: req.user!.userId },
      data: { isActive: false, deactivationRequestedAt: new Date() },
    });
    await tx.userSession.updateMany({
      where: { userId: req.user!.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });
  await logSecurityEvent(req.user.userId, 'ACCOUNT_DEACTIVATED');
  res.clearCookie('wv_session', { path: '/' });
  res.json({ deactivated: true });
}
