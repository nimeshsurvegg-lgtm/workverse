import { Response } from 'express';
import { ProfileVisibility } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { createNotification } from '../services/notification.service';

export async function unifiedSearch(req: AuthRequest, res: Response): Promise<void> {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.json({ workspaces: [], candidates: [], events: [], companies: [] });
      return;
    }

    let isVerifiedCompany = false;
    if (req.user?.role === 'COMPANY') {
      const m = await prisma.companyMember.findFirst({
        where: { userId: req.user.userId },
        include: { company: { select: { isVerified: true } } },
      });
      isVerifiedCompany = Boolean(m?.company.isVerified);
    }

    const allowedVisibilities: ProfileVisibility[] =
      req.user?.role === 'ADMIN' || isVerifiedCompany ? ['PUBLIC', 'COMPANIES_ONLY'] : ['PUBLIC'];

    const [workspaces, candidates, events, companies] = await Promise.all([
      prisma.workspace.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { city: { contains: q, mode: 'insensitive' } },
            { address: { contains: q, mode: 'insensitive' } },
          ],
        },
        include: { listings: { where: { isActive: true }, take: 1 } },
        take: 5,
      }),
      prisma.candidateProfile.findMany({
        where: {
          visibility: { in: allowedVisibilities },
          openToWork: true,
          user: { isActive: true },
          OR: [
            { headline: { contains: q, mode: 'insensitive' } },
            { preferredLocation: { contains: q, mode: 'insensitive' } },
            { user: { fullName: { contains: q, mode: 'insensitive' } } },
          ],
        },
        include: { user: { select: { id: true, fullName: true } } },
        take: 5,
      }),
      prisma.event.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { city: { contains: q, mode: 'insensitive' } },
            { category: { contains: q, mode: 'insensitive' } },
          ],
        },
        include: { workspace: { select: { id: true, name: true, city: true } } },
        take: 5,
      }),
      prisma.company.findMany({
        where: {
          isVerified: true,
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { industry: { contains: q, mode: 'insensitive' } },
            { location: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, industry: true, location: true },
        take: 5,
      }),
    ]);

    res.json({ workspaces, candidates, events, companies });
  } catch (err) {
    console.error('unifiedSearch error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
}

export async function listEvents(req: AuthRequest, res: Response): Promise<void> {
  try {
    const city = String(req.query.city || '').trim();
    const category = String(req.query.category || '').trim();

    const events = await prisma.event.findMany({
      where: {
        ...(city && city !== 'ALL' ? { city: { contains: city, mode: 'insensitive' } } : {}),
        ...(category && category !== 'ALL' ? { category } : {}),
      },
      include: {
        company: { select: { id: true, name: true, isVerified: true } },
        workspace: { select: { id: true, name: true, address: true, city: true } },
        registrations: req.user
          ? { where: { userId: req.user.userId }, select: { id: true } }
          : false,
        _count: { select: { registrations: true } },
      },
      orderBy: { eventDate: 'asc' },
    });

    res.json({
      events: events.map((ev) => ({
        ...ev,
        isRegistered: Array.isArray(ev.registrations) && ev.registrations.length > 0,
        registeredCount: ev._count.registrations,
      })),
    });
  } catch {
    res.status(500).json({ error: 'Failed to load events' });
  }
}

export async function createEvent(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { title, description, category, city, venue, eventDate, capacity, workspaceId } = req.body;
    let companyId: string | null = null;
    if (req.user.role === 'COMPANY') {
      const m = await prisma.companyMember.findFirst({ where: { userId: req.user.userId } });
      companyId = m?.companyId || null;
    }

    const event = await prisma.event.create({
      data: {
        organizerId: req.user.userId,
        companyId,
        workspaceId: workspaceId || null,
        title,
        description,
        category: category || 'Networking',
        city,
        venue,
        eventDate: new Date(eventDate),
        capacity: Number(capacity) || 40,
      },
      include: {
        company: { select: { id: true, name: true } },
        workspace: { select: { id: true, name: true, city: true } },
      },
    });

    res.status(201).json({ event });
  } catch (err) {
    console.error('createEvent error:', err);
    res.status(500).json({ error: 'Failed to create event' });
  }
}

export async function toggleEventRegistration(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const eventId = String(req.params.id);
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { _count: { select: { registrations: true } } },
    });
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const existing = await prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId, userId: req.user.userId } },
    });

    if (existing) {
      await prisma.eventRegistration.delete({ where: { id: existing.id } });
      res.json({ registered: false });
      return;
    }

    if (event._count.registrations >= event.capacity) {
      res.status(409).json({ error: 'Event is at full capacity' });
      return;
    }

    await prisma.eventRegistration.create({
      data: { eventId, userId: req.user.userId },
    });

    await createNotification({
      userId: req.user.userId,
      type: 'SYSTEM',
      title: 'Event RSVP Confirmed',
      message: `You are registered for ${event.title} in ${event.city}.`,
      link: '/ecosystem',
    });

    res.status(201).json({ registered: true });
  } catch {
    res.status(500).json({ error: 'Failed to update event registration' });
  }
}
