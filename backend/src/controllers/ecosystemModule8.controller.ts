import { Response } from 'express';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';

/* ============================================================
   SCREEN 50 — PROFESSIONAL NETWORKING (PRIVACY-SAFE)
   ============================================================ */
export async function discoverNetwork(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const q = String(req.query.q || '').trim().toLowerCase();
  const [users, connections] = await Promise.all([
    prisma.user.findMany({
      where: {
        isActive: true,
        id: { not: req.user.userId },
        role: { not: 'ADMIN' },
      },
      select: {
        id: true,
        fullName: true,
        role: true,
        candidateProfile: {
          select: {
            headline: true,
            preferredLocation: true,
            visibility: true,
            skills: { select: { skill: { select: { name: true } } } },
          },
        },
        companyMemberships: {
          take: 1,
          select: { title: true, company: { select: { name: true, location: true } } },
        },
      },
      take: 40,
    }),
    prisma.professionalConnection.findMany({
      where: {
        OR: [{ requesterId: req.user.userId }, { recipientId: req.user.userId }],
      },
    }),
  ]);

  const connMap = new Map<string, { id: string; status: string; isRequester: boolean }>();
  for (const c of connections) {
    const otherId = c.requesterId === req.user.userId ? c.recipientId : c.requesterId;
    connMap.set(otherId, { id: c.id, status: c.status, isRequester: c.requesterId === req.user.userId });
  }

  // Never expose private emails, phone numbers, resumes, CTC, or workspace bookings!
  const profiles = users
    .filter((u) => u.candidateProfile?.visibility !== 'PRIVATE')
    .map((u) => {
      const conn = connMap.get(u.id);
      const skills = u.candidateProfile?.skills.map((s) => s.skill.name) || [];
      const headline =
        u.candidateProfile?.headline ||
        (u.companyMemberships[0]
          ? `${u.companyMemberships[0].title} at ${u.companyMemberships[0].company.name}`
          : 'WORKVERSE Member');
      const location =
        u.candidateProfile?.preferredLocation || u.companyMemberships[0]?.company.location || 'India';
      return {
        userId: u.id,
        fullName: u.fullName,
        headline,
        location,
        skills: skills.slice(0, 5),
        connectionId: conn?.id || null,
        connectionStatus: conn
          ? conn.status === 'CONNECTED'
            ? 'CONNECTED'
            : conn.status === 'PENDING'
              ? conn.isRequester
                ? 'REQUEST_SENT'
                : 'REQUEST_RECEIVED'
              : conn.status
          : 'NOT_CONNECTED',
      };
    })
    .filter((p) => {
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.headline.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.skills.some((s) => s.toLowerCase().includes(q))
      );
    });

  res.json({ profiles });
}

export async function sendConnectionRequest(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const recipientId = String(req.body.recipientId || '');
  if (!recipientId || recipientId === req.user.userId) {
    res.status(400).json({ error: 'Valid recipient is required.' });
    return;
  }
  const existing = await prisma.professionalConnection.findFirst({
    where: {
      OR: [
        { requesterId: req.user.userId, recipientId },
        { requesterId: recipientId, recipientId: req.user.userId },
      ],
    },
  });
  if (existing) {
    res.status(409).json({ error: 'A connection or request already exists.' });
    return;
  }
  const created = await prisma.professionalConnection.create({
    data: {
      requesterId: req.user.userId,
      recipientId,
      status: 'PENDING',
      note: req.body.note ? String(req.body.note).slice(0, 240) : null,
    },
  });
  res.status(201).json({ connection: created });
}

export async function respondConnectionRequest(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const id = String(req.params.id);
  const action = req.body.action === 'ACCEPT' ? 'CONNECTED' : 'DECLINED';
  const existing = await prisma.professionalConnection.findFirst({
    where: { id, recipientId: req.user.userId, status: 'PENDING' },
  });
  if (!existing) {
    res.status(404).json({ error: 'Pending request not found.' });
    return;
  }
  const updated = await prisma.professionalConnection.update({
    where: { id },
    data: { status: action, respondedAt: new Date() },
  });
  res.json({ connection: updated });
}

/* ============================================================
   SCREEN 52 — CORPORATE WORKSPACE BENEFITS
   ============================================================ */
export async function getWorkspaceBenefits(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const [membership, partnerWorkspaces] = await Promise.all([
    prisma.companyMember.findFirst({
      where: { userId: req.user.userId },
      include: { company: { select: { id: true, name: true, location: true, workspaceCredits: true, isVerified: true } } },
    }),
    prisma.workspace.findMany({
      where: { isActive: true },
      include: { listings: { take: 1, select: { pricePerDay: true } } },
      take: 6,
    }),
  ]);

  res.json({
    eligible: Boolean(membership),
    company: membership?.company || null,
    partners: partnerWorkspaces.map((w) => ({
      id: w.id,
      name: w.name,
      city: w.city,
      address: w.address,
      pricePerDay: w.listings[0]?.pricePerDay || 290,
      isVerified: w.isVerified,
    })),
  });
}
