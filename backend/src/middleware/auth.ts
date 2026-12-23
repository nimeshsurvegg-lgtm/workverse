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
