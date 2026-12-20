import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { getIstNow } from '../utils/operations';
import { timeToMinutes } from '../utils/availability';

export const SUPPORTED_CITIES = ['Mumbai', 'Navi Mumbai', 'Pune'] as const;
export const INDIAN_MOBILE_REGEX = /^\+91[6-9]\d{9}$/;

export function validatePublicSearchParams(params: {
  city?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
}): { ok: boolean; error?: string } {
  if (params.city && !SUPPORTED_CITIES.some((c) => c.toLowerCase() === params.city!.trim().toLowerCase())) {
    return {
      ok: false,
      error: `City must be one of our active regions: ${SUPPORTED_CITIES.join(', ')}.`,
    };
  }
  if (params.date) {
    const ist = getIstNow();
    if (params.date < ist.dateStr) {
      return { ok: false, error: 'Search date cannot be in the past (Asia/Kolkata time).' };
    }
  }
  if (params.startTime && params.endTime) {
    if (timeToMinutes(params.endTime) <= timeToMinutes(params.startTime)) {
      return { ok: false, error: 'End time must be after start time.' };
    }
  }
  return { ok: true };
}

export async function getFeaturedWorkspaces(_req: Request, res: Response): Promise<void> {
  try {
    const rows = await prisma.workspace.findMany({
      where: {
        isActive: true,
        city: { in: [...SUPPORTED_CITIES] },
      },
      include: {
        listings: {
          where: { isActive: true },
          orderBy: { pricePerDay: 'asc' },
        },
        desks: {
          select: { id: true, status: true },
        },
        reviews: {
          select: { rating: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });

    const workspaces = rows.map((ws) => {
      const reviewCount = ws.reviews.length;
      const rating =
        reviewCount > 0
          ? Number((ws.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
          : null;
      const minHourly = ws.listings.length
        ? Math.min(...ws.listings.map((l) => l.pricePerHour))
        : null;
      const minDaily = ws.listings.length
        ? Math.min(...ws.listings.map((l) => l.pricePerDay))
        : null;

      return {
        id: ws.id,
        name: ws.name,
        city: ws.city,
        address: ws.address,
        facilities: ws.facilities,
        isVerified: ws.isVerified,
        minPricePerHour: minHourly,
        minPricePerDay: minDaily,
        currency: 'INR',
        totalDesks: ws.desks.length,
        availableDesks: ws.desks.filter((d) => d.status === 'AVAILABLE').length,
        reviewCount,
        rating, // Strictly null when reviewCount === 0 (no fabricated ratings)
      };
    });

    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ workspaces, supportedCities: SUPPORTED_CITIES });
  } catch {
    res.status(500).json({ error: 'Unable to fetch featured workspaces.' });
  }
}

export async function getPlatformOverview(_req: Request, res: Response): Promise<void> {
  try {
    const [activeWorkspaces, verifiedCompanies, activeCandidates] = await Promise.all([
      prisma.workspace.count({ where: { isActive: true, city: { in: [...SUPPORTED_CITIES] } } }),
      prisma.company.count({ where: { isVerified: true } }),
      prisma.candidateProfile.count({ where: { visibility: { not: 'PRIVATE' } } }),
    ]);

    res.setHeader('Cache-Control', 'public, max-age=900');
    res.json({
      phase: 'Phase 1 (Active)',
      supportedCities: SUPPORTED_CITIES,
      plannedCities: ['Bengaluru', 'Hyderabad', 'Delhi NCR'],
      metrics: {
        activeWorkspaces,
        verifiedCompanies,
        discoverableCandidates: activeCandidates,
      },
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    });
  } catch {
    res.status(500).json({ error: 'Unable to load platform overview.' });
  }
}

export function getPublicPlans(_req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'public, max-age=900');
  res.json({
    gstPercent: 18,
    currency: 'INR',
    gatewayConfigured: Boolean(process.env.RAZORPAY_KEY_ID || process.env.STRIPE_SECRET_KEY),
    plans: {
      professionals: [
        {
          id: 'candidate-core',
          name: 'Candidate Core',
          badge: 'Free Forever',
          priceInr: 0,
          billing: 'Free',
          features: [
            'Unlimited profile updates',
            'Private resume vault (up to 3 versions planned)',
            'Unlimited interview responses',
            'Standard DeskShare booking access (pay per booking)',
          ],
        },
      ],
      employers: [
        {
          id: 'recruiter-starter',
          name: 'Recruiter Starter',
          badge: 'Configurable',
          priceInr: null,
          billing: 'TBD / Seat',
          features: ['Basic talent discovery', 'Shortlists & interview scheduling', 'Company verification request'],
        },
        {
          id: 'recruiter-growth',
          name: 'Recruiter Growth',
          badge: 'Planned',
          priceInr: null,
          billing: 'TBD / Seat',
          features: ['Multi-recruiter seats', 'Saved search alerts', 'Pipeline funnel analytics'],
        },
        {
          id: 'recruiter-enterprise',
          name: 'Recruiter Enterprise',
          badge: 'Planned',
          priceInr: null,
          billing: 'Custom',
          features: ['Dedicated branch management', 'Employee DeskShare credits', 'Governance & audit exports'],
        },
      ],
      providers: [
        {
          id: 'provider-standard',
          name: 'Workspace Provider Standard',
          badge: 'Zero Upfront Listing Fee',
          priceInr: 0,
          billing: 'Commission per completed booking (TBD)',
          features: [
            'Interactive floor plan & desk inventory mapping',
            'Operating hours, buffer & cancellation rule engine',
            'Check-in / check-out verification & late-exit calculator',
          ],
        },
      ],
    },
  });
}
