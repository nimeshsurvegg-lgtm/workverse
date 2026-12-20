import { Request, Response } from 'express';
import { prisma } from '../utils/prisma';
import { enquirySchema, newsletterSchema, analyticsEventSchema } from '../validators/public.validator';

export const SUPPORTED_REGIONS = [
  { name: 'Mumbai', state: 'Maharashtra', status: 'ACTIVE', note: 'Initial supported region' },
  { name: 'Navi Mumbai', state: 'Maharashtra', status: 'ACTIVE', note: 'Initial supported region' },
  { name: 'Pune', state: 'Maharashtra', status: 'ACTIVE', note: 'Initial supported region' },
];

const SUPPORTED_CITY_NAMES = ['Mumbai', 'Navi Mumbai', 'Pune'];

const DEFAULT_OPPORTUNITIES = [
  {
    id: 'demo-opp-1',
    title: 'Frontend Developer Intern',
    companyName: 'Banyan Technologies',
    location: 'Mumbai',
    experience: '0–1 yrs',
    salaryRange: '₹3–5 LPA (illustrative)',
    employmentType: 'Internship',
    postedAt: 'Illustrative Demo',
    isDemo: true,
  },
  {
    id: 'demo-opp-2',
    title: 'Backend Developer',
    companyName: 'VervePay',
    location: 'Navi Mumbai',
    experience: '1–3 yrs',
    salaryRange: '₹5–8 LPA (illustrative)',
    employmentType: 'Full-Time',
    postedAt: 'Illustrative Demo',
    isDemo: true,
  },
  {
    id: 'demo-opp-3',
    title: 'UI/UX Designer',
    companyName: 'Kintsugi Design Lab',
    location: 'Pune',
    experience: '1–3 yrs',
    salaryRange: '₹4–7 LPA (illustrative)',
    employmentType: 'Full-Time',
    postedAt: 'Illustrative Demo',
    isDemo: true,
  },
];

const DEFAULT_HOW_IT_WORKS_FAQS = [
  {
    q: 'What is WORKVERSE?',
    a: 'WORKVERSE is one connected professional ecosystem that brings Reverse Recruitment and DeskShare together under a single account, initially focused on Mumbai, Navi Mumbai and Pune.',
  },
  {
    q: 'Is WORKVERSE a recruitment platform or a workspace marketplace?',
    a: 'It is both—connected by design. Employers can discover talent and list unused office desks, while professionals can manage career opportunities and book desks from one account.',
  },
  {
    q: 'Do I need separate accounts for Recruitment and DeskShare?',
    a: 'No. One account gives you access to both capabilities according to your assigned role and permissions, while keeping your recruitment privacy strictly separated from workspace bookings.',
  },
  {
    q: 'Can employers list their unused office desks?',
    a: 'Yes. Verified company accounts can list surplus desks, cabins and meeting rooms through the same company portal they use for hiring.',
  },
  {
    q: 'Can candidates choose individual desks?',
    a: 'Yes. Where a workspace has a configured floor plan, you can inspect the office layout, see desk categories and current availability, and select a specific desk before checkout.',
  },
  {
    q: 'How do workspace bookings work?',
    a: 'Choose your city, date, time window and desk, review the office rules and price breakdown, and confirm. Booking checks run inside database transactions to prevent double bookings and overlapping user reservations.',
  },
  {
    q: 'How does office entry verification work?',
    a: 'Every confirmed booking includes a pass and check-in code (WV-CHK-...). Providers verify entry on arrival and verify exit on checkout. Camera QR scanning is not wired yet; manual code verification is live.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes, according to the workspace cancellation policy shown before booking. Demo-mode reservations clearly mark simulated refunds and never claim a real gateway charge or refund.',
  },
  {
    q: 'Where is WORKVERSE currently available?',
    a: 'WORKVERSE is initially focused on Mumbai, Navi Mumbai and Pune. Other cities are not currently advertised as active service areas.',
  },
  {
    q: 'Can workspace providers manage their own availability?',
    a: 'Yes. Providers can configure operating hours, date-specific availability overrides, blocked dates, desk maintenance statuses, and buffer times between bookings.',
  },
];

const DEFAULT_PRICING_FAQS = [
  {
    q: 'Is candidate registration free?',
    a: 'Yes. Creating a candidate profile, controlling visibility, managing interview invitations, and discovering workspaces are free. Workspace bookings are charged per the selected listing.',
  },
  {
    q: 'Do employers need a subscription?',
    a: 'Commercial employer subscription prices have not been finalised yet. During the initial phase, core hiring features are configurable and planned tiers are clearly labelled.',
  },
  {
    q: 'Do workspace providers pay a subscription?',
    a: 'Provider tier pricing is not finalised yet. All planned provider tiers are displayed transparently as configurable / TBD.',
  },
  {
    q: 'Are workspace booking prices fixed?',
    a: 'No. Each provider sets their own hourly and daily rates in INR. You always see the complete breakdown before confirming.',
  },
  {
    q: 'Are taxes included?',
    a: 'Applicable taxes and platform fees are shown explicitly in the booking breakdown when configured. In the illustrative ₹250/day example, additional fees are ₹0.',
  },
  {
    q: 'Are cancellations refundable?',
    a: 'Refund eligibility depends on the specific workspace cancellation policy and timing displayed before checkout. Demo-mode bookings simulate refunds clearly without real payment gateway claims.',
  },
  {
    q: 'Can companies list unused desks?',
    a: 'Yes. Verified companies can monetise unused office capacity alongside recruitment inside one connected portal.',
  },
  {
    q: 'Can plans be changed later?',
    a: 'Yes. Plan structures are database-configurable so commercial tiers can be introduced or adjusted smoothly as the platform matures.',
  },
];

async function fetchPublicWorkspaces() {
  const workspaces = await prisma.workspace.findMany({
    where: {
      isActive: true,
      city: { in: SUPPORTED_CITY_NAMES },
    },
    include: {
      listings: {
        where: { isActive: true },
        orderBy: { pricePerDay: 'asc' },
      },
      desks: {
        select: { id: true, code: true, status: true, zone: true },
      },
      reviews: {
        select: { rating: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 6,
  });

  return workspaces.map((ws) => {
    const reviewCount = ws.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Number((ws.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
        : null;
    return {
      id: ws.id,
      name: ws.name,
      city: ws.city,
      address: ws.address,
      category: ws.listings[0]?.type || 'HOT_DESK',
      minPricePerDay: ws.listings[0]?.pricePerDay ?? null,
      currency: ws.listings[0]?.currency || 'INR',
      facilities: ws.facilities.slice(0, 4),
      totalDesks: ws.desks.length,
      availableDesks: ws.desks.filter((d) => d.status === 'AVAILABLE').length,
      reviewCount,
      avgRating,
      isDemo: true,
    };
  });
}

async function fetchPublicOpportunities() {
  const dbRoles = await prisma.jobRole.findMany({
    where: {
      isActive: true,
      company: { isVerified: true },
    },
    include: {
      company: { select: { name: true, location: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 3,
  });

  if (dbRoles.length >= 2) {
    return dbRoles.map((r) => ({
      id: r.id,
      title: r.title,
      companyName: r.company.name,
      location: r.location || r.company.location,
      experience: r.workMode,
      salaryRange:
        r.salaryMin && r.salaryMax
          ? `₹${Math.round(r.salaryMin / 100000)}–${Math.round(r.salaryMax / 100000)} LPA (illustrative)`
          : 'Competitive (illustrative)',
      employmentType: 'Full-Time',
      postedAt: 'Illustrative Demo',
      isDemo: true,
    }));
  }
  return DEFAULT_OPPORTUNITIES;
}

async function fetchPublicEvents() {
  const events = await prisma.event.findMany({
    where: { city: { in: SUPPORTED_CITY_NAMES } },
    include: {
      company: { select: { name: true } },
      workspace: { select: { name: true, city: true } },
    },
    orderBy: { eventDate: 'asc' },
    take: 4,
  });

  return events.map((ev) => ({
    id: ev.id,
    title: ev.title,
    organizer: ev.company?.name || ev.workspace?.name || 'WORKVERSE Community',
    date: ev.eventDate.toISOString(),
    location: `${ev.venue}, ${ev.city}`,
    city: ev.city,
    category: ev.category,
    isDemo: true,
  }));
}

export async function getHomepage(_req: Request, res: Response): Promise<void> {
  try {
    const [opportunities, workspaces, events] = await Promise.all([
      fetchPublicOpportunities(),
      fetchPublicWorkspaces(),
      fetchPublicEvents(),
    ]);

    res.json({
      hero: {
        headline: 'YOUR WORK. YOUR SPACE. YOUR NEXT OPPORTUNITY.',
        subtitle:
          'One professional ecosystem to discover career opportunities, connect with employers and find the right place to work.',
        supportingLine: 'Discover talent. Find opportunities. Book your workspace. All in one place.',
        primaryCta: { label: 'Explore WORKVERSE', href: '/register' },
        secondaryCta: { label: 'See How It Works', href: '/how-it-works' },
      },
      supportedRegions: SUPPORTED_REGIONS,
      featuredOpportunities: opportunities,
      featuredWorkspaces: workspaces,
      featuredEvents: events,
      notice: 'Demo opportunities, workspaces and events are illustrative for Mumbai, Navi Mumbai and Pune.',
    });
  } catch {
    res.status(500).json({ error: 'Unable to load homepage content.' });
  }
}

export async function getFeaturedOpportunities(_req: Request, res: Response): Promise<void> {
  try {
    const opportunities = await fetchPublicOpportunities();
    res.json({ opportunities, isIllustrative: true });
  } catch {
    res.status(500).json({ error: 'Unable to load featured opportunities.' });
  }
}

export async function getFeaturedWorkspaces(_req: Request, res: Response): Promise<void> {
  try {
    const workspaces = await fetchPublicWorkspaces();
    res.json({ workspaces, supportedRegions: SUPPORTED_CITY_NAMES });
  } catch {
    res.status(500).json({ error: 'Unable to load featured workspaces.' });
  }
}

export async function getFeaturedEvents(_req: Request, res: Response): Promise<void> {
  try {
    const events = await fetchPublicEvents();
    res.json({ events, supportedRegions: SUPPORTED_CITY_NAMES });
  } catch {
    res.status(500).json({ error: 'Unable to load featured events.' });
  }
}

export async function getAbout(_req: Request, res: Response): Promise<void> {
  try {
    const sections = await prisma.publicContent.findMany({
      where: { pageSlug: 'about', status: 'PUBLISHED' },
    });
    res.json({
      mission:
        'To make professional opportunities and workspace access more connected, accessible and useful for individuals and businesses.',
      vision:
        'To build a professional ecosystem where finding opportunities, connecting with people and accessing the right workspace feel like parts of one seamless experience.',
      supportedRegions: SUPPORTED_REGIONS,
      sections,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load about page content.' });
  }
}

export async function getHowItWorks(_req: Request, res: Response): Promise<void> {
  try {
    res.json({
      supportedRegions: SUPPORTED_REGIONS,
      faqs: DEFAULT_HOW_IT_WORKS_FAQS,
    });
  } catch {
    res.status(500).json({ error: 'Unable to load how-it-works content.' });
  }
}

export async function getPricing(_req: Request, res: Response): Promise<void> {
  try {
    const plans = await prisma.pricingPlan.findMany({
      where: { isPublished: true },
      include: {
        features: { orderBy: { displayOrder: 'asc' } },
      },
      orderBy: [{ audienceType: 'asc' }, { displayOrder: 'asc' }],
    });

    res.json({
      candidatePlans: plans.filter((p) => p.audienceType === 'CANDIDATE'),
      employerPlans: plans.filter((p) => p.audienceType === 'EMPLOYER'),
      providerPlans: plans.filter((p) => p.audienceType === 'PROVIDER'),
      bookingExample: {
        label: 'Illustrative Workspace Booking Example',
        basePrice: 250,
        durationLabel: '1 day',
        additionalFees: 0,
        taxes: 0,
        total: 250,
        currency: 'INR',
        note: 'Actual booking totals are calculated dynamically from the selected workspace listing, duration, configured taxes and any applicable platform fees.',
      },
      faqs: DEFAULT_PRICING_FAQS,
      disclaimer:
        'Commercial subscription pricing has not been finalised. Plans marked Planned or TBD are configurable placeholders, not active paid subscriptions.',
    });
  } catch {
    res.status(500).json({ error: 'Unable to load pricing configuration.' });
  }
}

export async function submitEnquiry(req: Request, res: Response): Promise<void> {
  try {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your enquiry details.',
        issues: parsed.error.issues,
      });
      return;
    }

    const { name, email, mobile, category, message } = parsed.data;

    // Basic duplicate guard within 2 minutes
    const recent = await prisma.publicEnquiry.findFirst({
      where: {
        email: email.toLowerCase(),
        message,
        createdAt: { gt: new Date(Date.now() - 2 * 60 * 1000) },
      },
    });
    if (recent) {
      res.status(409).json({
        error: 'We have already received this enquiry. Please wait a couple of minutes before resubmitting.',
      });
      return;
    }

    const enquiry = await prisma.publicEnquiry.create({
      data: {
        name,
        email: email.toLowerCase(),
        mobile: mobile || null,
        category,
        message,
        consentAt: new Date(),
        status: 'NEW',
      },
      select: { id: true, category: true, status: true, createdAt: true },
    });

    res.status(201).json({
      enquiry,
      message: 'Enquiry saved. Our team will review it once support intake is active.',
    });
  } catch {
    res.status(500).json({ error: 'Unable to submit enquiry right now.' });
  }
}

export async function subscribeNewsletter(req: Request, res: Response): Promise<void> {
  try {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please enter a valid email address.',
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing) {
      res.status(200).json({
        alreadySubscribed: true,
        message: 'This email is already saved for WORKVERSE product updates.',
      });
      return;
    }

    await prisma.newsletterSubscriber.create({
      data: { email, status: 'SUBSCRIBED', consentAt: new Date() },
    });

    res.status(201).json({
      alreadySubscribed: false,
      message:
        'Saved! Email sending is not yet connected in demo mode, so your email has been stored securely for future launch updates.',
    });
  } catch {
    res.status(500).json({ error: 'Unable to save newsletter subscription.' });
  }
}

export async function recordAnalyticsEvent(req: Request, res: Response): Promise<void> {
  try {
    const parsed = analyticsEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid analytics payload.' });
      return;
    }

    await prisma.publicAnalyticsEvent.create({
      data: {
        eventType: parsed.data.eventType,
        pagePath: parsed.data.pagePath,
        sessionIdentifier: parsed.data.sessionIdentifier || null,
        metadata: (parsed.data.metadata || {}) as object,
      },
    });

    res.status(201).json({ recorded: true });
  } catch {
    res.status(500).json({ error: 'Unable to record event.' });
  }
}
