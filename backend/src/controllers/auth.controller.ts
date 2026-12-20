import crypto from 'crypto';
import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';
import { signToken } from '../utils/jwt';
import { AuthRequest } from '../middleware/auth';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') + '-' + Math.random().toString(36).slice(2, 6);
}

export async function register(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { email, password, fullName, role, companyName, industry, location } = req.body;

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash,
          fullName,
          role,
          isVerified: role === 'CANDIDATE',
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          avatarUrl: true,
          isVerified: true,
          createdAt: true,
        },
      });

      if (role === 'COMPANY') {
        const company = await tx.company.create({
          data: {
            name: companyName || `${fullName}'s Company`,
            slug: slugify(companyName || fullName),
            industry: industry || 'Technology',
            location: location || 'San Francisco, CA',
            description: 'Innovative team hiring talent and sharing workspace on WORKVERSE.',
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
            bio: 'Passionate professional exploring reverse recruitment and flexible workspaces on WORKVERSE.',
            preferredLocation: location || 'Remote / Hybrid',
          },
        });
      }

      return created;
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json({ user, token });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
}

export async function login(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        companyMemberships: { include: { company: true } },
        candidateProfile: { select: { id: true, headline: true, visibility: true } },
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Your account has been deactivated. Contact support.' });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const { passwordHash: _pw, resetToken: _rt, resetExpires: _re, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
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
        fullName: true,
        avatarUrl: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        candidateProfile: {
          include: { skills: { include: { skill: true } } },
        },
        companyMemberships: {
          include: { company: true },
        },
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
    const email = String(req.body.email).toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.json({ message: 'If an account exists, a reset token has been generated.' });
      return;
    }
    const rawToken = `wv-rst-${crypto.randomBytes(16).toString('hex')}`;
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const resetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: hashedToken, resetExpires },
    });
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
    const hashedToken = crypto.createHash('sha256').update(String(token)).digest('hex');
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
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetExpires: null },
    });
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
    data: { isVerified: true },
  });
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
  await prisma.user.update({
    where: { id: req.user.userId },
    data: { isActive: false },
  });
  res.json({ deactivated: true });
}
