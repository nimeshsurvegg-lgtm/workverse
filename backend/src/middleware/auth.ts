import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { verifyToken, JwtPayload } from '../utils/jwt';
import { prisma } from '../utils/prisma';
import { parseCookies, sha256 } from '../utils/authSecurity';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const cookies = parseCookies(req.headers.cookie);
    const token = bearer || cookies.wv_session;

    if (!token) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const decoded = verifyToken(token);

    // Run session revocation check and user status lookup in parallel (halves DB round-trip latency)
    const [session, user] = await Promise.all([
      prisma.userSession.findUnique({
        where: { tokenHash: sha256(token) },
        select: { revokedAt: true, expiresAt: true },
      }),
      prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true, isActive: true },
      }),
    ]);

    if (session && (session.revokedAt || session.expiresAt < new Date())) {
      res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
      return;
    }

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Account is inactive or not found' });
      return;
    }

    req.user = { userId: user.id, email: user.email, role: user.role };
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}

export async function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const cookies = parseCookies(req.headers.cookie);
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : cookies.wv_session;
    if (token) {
      const decoded = verifyToken(token);
      req.user = decoded;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action' });
      return;
    }
    next();
  };
}

/**
 * Strict Platform Admin Separation:
 * Prevents ADMIN accounts from executing customer, candidate, recruiter, or provider operational actions.
 * Admin inspection must use dedicated read-only /api/admin oversight endpoints.
 */
export function forbidAdminAction(actionLabel = 'this marketplace action') {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (req.user?.role === 'ADMIN') {
      res.status(403).json({
        error: `Platform Administrators cannot perform ${actionLabel}. Use read-only Admin Oversight tools instead.`,
        code: 'ADMIN_ROLE_SEPARATED',
      });
      return;
    }
    next();
  };
}

/**
 * Server-side User Restriction Enforcement:
 * Blocks users with an ACTIVE, non-expired UserRestriction covering `scope` or `GLOBAL`.
 */
export function enforceNotRestricted(scope: 'GLOBAL' | 'BOOKING' | 'RECRUITMENT' | 'PROVIDER' | 'MESSAGING') {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }
      if (req.user.role === 'ADMIN') {
        next();
        return;
      }
      const now = new Date();
      const restriction = await prisma.userRestriction.findFirst({
        where: {
          userId: req.user.userId,
          status: { in: ['ACTIVE', 'UNDER_APPEAL'] },
          scope: { in: ['GLOBAL', scope] },
          restrictionType: { not: 'WARNING' },
          startsAt: { lte: now },
          OR: [{ endsAt: null }, { endsAt: { gt: now } }],
        },
        select: { id: true, scope: true, restrictionType: true, reasonCategory: true, explanation: true, endsAt: true },
        orderBy: { createdAt: 'desc' },
      });
      if (restriction) {
        res.status(403).json({
          error: `Your account is restricted from ${scope.toLowerCase()} actions (${restriction.reasonCategory}). ${restriction.explanation}`,
          code: 'USER_RESTRICTED',
          restriction: {
            scope: restriction.scope,
            type: restriction.restrictionType,
            reasonCategory: restriction.reasonCategory,
            endsAt: restriction.endsAt,
          },
        });
        return;
      }
      next();
    } catch (err) {
      console.error('Restriction check error:', err);
      next();
    }
  };
}
