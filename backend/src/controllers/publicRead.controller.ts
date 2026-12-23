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
    customerBookingFeeInr: 0,
    gatewayConfigured: Boolean(process.env.RAZORPAY_KEY_ID || process.env.STRIPE_SECRET_KEY),
    plans: {
      professionals: [
        {
          id: 'candidate-core',
          name: 'Free Core',
          badge: 'Live · Free Forever',
          priceInr: 0,
          annualPriceInr: 0,
          billing: 'Free',
          features: [
            'Unlimited profile & skills updates',
            'Full visibility & company blocklist control',
            'Unlimited interview responses',
            'DeskShare browsing & booking (pay per booking)',
          ],
        },
        {
          id: 'career-plus',
          name: 'Career Plus',
          badge: 'Planned (~17% off annual)',
          priceInr: 299,
          annualPriceInr: 2990,
          billing: 'per month + 18% GST',
          features: [
            'Everything in Free Core',
            'Enhanced career analytics (Planned)',
            'Up to 5 resume versions (Planned)',
            'Optional bundled desk credits (TBD)',
          ],
        },
      ],
      employers: [
        {
          id: 'recruiter-trial',
          name: 'Trial',
          badge: '14 Days · No Card',
          priceInr: 0,
          annualPriceInr: 0,
          billing: '14-day trial',
          features: ['1 active hiring role', '10 profile views/mo', '5 interview invites/mo', '1 team seat'],
        },
        {
          id: 'recruiter-starter',
          name: 'Starter',
          badge: 'Proposed Launch',
          priceInr: 1999,
          annualPriceInr: 19990,
          billing: 'per month + 18% GST (~17% off annual)',
          features: [
            '3 active hiring roles',
            '100 profiles/mo & 5 shortlist folders',
            '30 interview invites/mo · 2 team seats',
            'List up to 10 unused office desks',
          ],
        },
        {
          id: 'recruiter-growth',
          name: 'Growth',
          badge: 'Proposed Launch',
          priceInr: 4999,
          annualPriceInr: 49990,
          billing: 'per month + 18% GST (~17% off annual)',
          features: [
            '10 active hiring roles · 500 profiles/mo',
            'Unlimited shortlists · 150 invites/mo',
            '5 team seats · Funnel analytics (Planned)',
            'List up to 50 unused office desks',
          ],
        },
        {
          id: 'recruiter-enterprise',
          name: 'Enterprise',
          badge: 'Future / Custom',
          priceInr: null,
          annualPriceInr: null,
          billing: 'Custom annual contract',
          features: ['Unlimited roles & seats', 'Multi-branch DeskShare inventory', 'Custom reporting & SLA'],
        },
      ],
      providers: [
        {
          id: 'provider-commission',
          name: 'Commission-Only',
          badge: 'Recommended Launch',
          priceInr: 0,
          annualPriceInr: 0,
          billing: '10% commission on completed bookings (+ GST)',
          features: [
            '₹0 upfront listing fee · Up to 2 listings',
            'Floor map & desk inventory mapping',
            'Operating hours, buffers & blackout dates',
            'Check-in/exit verification & customer blocks',
          ],
        },
        {
          id: 'provider-pro',
          name: 'Provider Pro',
          badge: 'Planned Hybrid',
          priceInr: 1499,
          annualPriceInr: null,
          billing: '6% commission on completed bookings (+ GST)',
          features: [
            'Up to 10 workspace listings · 5 team seats',
            'Advanced occupancy analytics (Planned)',
            'Best above ₹37,500/mo gross GMV',
          ],
        },
      ],
      corporate: [
        {
          id: 'corp-growth',
          name: 'Growth Corp',
          badge: 'Planned Hybrid',
          priceInr: 9999,
          annualPriceInr: null,
          billing: 'per month + 18% GST',
          features: [
            'Hiring + DeskShare in one account',
            'Up to 2 branches (Phase 1 cities)',
            'Employee DeskShare credit wallet & HR/Facility RBAC',
          ],
        },
      ],
    },
  });
}
