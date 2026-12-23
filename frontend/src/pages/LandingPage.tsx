import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  DoorOpen,
  Eye,
  Laptop,
  Layers,
  Lock,
  LogOut,
  MapPin,
  MousePointerClick,
  QrCode,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { HubMarquee } from '@/components/CoolEffects';
import { HeroBackdropTree, SeasonalBanner } from '@/components/WinterTheme';
import {
  AnimatedAccordionBody,
  EASE_OUT,
  FadeUp,
  LiftCard,
  TextReveal,
} from '@/components/MotionPrimitives';
import { apiRequest } from '@/services/api';
import { formatCurrency } from '@/utils/format';

interface FeaturedWorkspace {
  id: string;
  name: string;
  city: string;
  address: string;
  facilities: string[];
  minPricePerHour: number | null;
  minPricePerDay: number | null;
  reviewCount: number;
  rating: number | null;
}

const PREVIEW_DESKS = [
  { id: 'D-01', zone: 'Quiet Window Zone', type: 'Hot Desk', price: 290, status: 'available' as const, perks: 'Power, Wi-Fi, Natural Light' },
  { id: 'D-02', zone: 'Quiet Window Zone', type: 'Hot Desk', price: 290, status: 'booked' as const, perks: 'Booked 10:00–18:00 IST' },
  { id: 'D-03', zone: 'Focus Pod', type: 'Ergonomic Desk', price: 350, status: 'available' as const, perks: '27" Monitor, Acoustic Panel' },
  { id: 'D-04', zone: 'Focus Pod', type: 'Ergonomic Desk', price: 350, status: 'hold' as const, perks: '10-min checkout hold active' },
  { id: 'D-05', zone: 'Team Bay', type: 'Dedicated Desk', price: 420, status: 'available' as const, perks: 'Lockable drawer, Dual power' },
  { id: 'D-06', zone: 'Meeting Annex', type: 'Call Booth', price: 180, status: 'available' as const, perks: 'Soundproof, Per-hour slot' },
];

const BOOKING_TIMELINE = [
  { step: '01', label: 'Discover', desc: 'Filter city, date, time & budget', icon: Compass },
  { step: '02', label: 'Select', desc: 'Pick an exact desk on the floor map', icon: MousePointerClick },
  { step: '03', label: 'Review', desc: 'Rules, GST, hours & cancellation', icon: ReceiptText },
  { step: '04', label: 'Book', desc: 'Server-locked overlap validation', icon: CalendarClock },
  { step: '05', label: 'Enter', desc: 'Check-in pass / QR code at desk', icon: DoorOpen },
  { step: '06', label: 'Work', desc: 'Quiet, verified space for your slot', icon: Laptop },
  { step: '07', label: 'Exit', desc: 'Timely checkout & condition record', icon: LogOut },
];

const RECRUITMENT_JOURNEYS = [
  {
    id: 'candidates',
    code: 'A1',
    icon: UserCheck,
    badge: 'Free Forever',
    badgeClass: 'bg-mint text-ink',
    title: 'Candidates',
    subtitle: 'Be discovered on your own terms',
    points: [
      'Build one professional profile',
      'Add skills, experience, CTC expectations & notice period',
      'Configure profile visibility (Public, Companies Only, Private)',
      'Receive structured interview invitations directly',
      'Accept, decline, or propose interview slots',
    ],
    ctaLabel: 'Build Your Profile',
    ctaTo: '/register?intent=candidate',
    ctaVariant: 'navy' as const,
  },
  {
    id: 'employers',
    code: 'A2',
    icon: Briefcase,
    badge: 'Hiring Teams',
    badgeClass: 'bg-sticky text-ink',
    title: 'Employers & Recruiters',
    subtitle: 'Recruiters operate on behalf of an employer / company',
    points: [
      'Register as an employer or authorised recruiter',
      'Complete company verification where required',
      'Discover candidates by verified skills, location & preferences',
      'Shortlist talent with structured team notes',
      'Send interview invitations & manage pipelines',
      'Configure recruitment team permissions',
    ],
    ctaLabel: 'Explore Talent',
    ctaTo: '/register?intent=company',
    ctaVariant: 'sticky' as const,
  },
];

const DESKSHARE_JOURNEYS = [
  {
    id: 'customers',
    code: 'B1',
    icon: Laptop,
    badge: 'Book a Desk',
    badgeClass: 'bg-cobalt text-white',
    title: 'Workspace Customers',
    subtitle: 'Pick an exact seat, not a vague pin',
    points: [
      'Search desks, cabins, and meeting rooms',
      'Inspect actual floor plans and desk categories',
      'Check availability by date and time slot',
      'Review operating hours and workspace terms upfront',
      'Book available spaces with server-locked validation',
      'Receive booking confirmation & QR access pass',
      'Manage passes, receipts, and booking history',
    ],
    ctaLabel: 'Find a Workspace',
    ctaTo: '/workspaces',
    ctaVariant: 'default' as const,
  },
  {
    id: 'providers',
    code: 'B2',
    icon: Building2,
    badge: 'Earn From Unused Space',
    badgeClass: 'bg-sticky text-ink',
    title: 'Workspace Providers',
    subtitle: 'Monetize spare desks and meeting rooms',
    points: [
      'Register and verify your provider account',
      'List desks, cabins, and meeting rooms',
      'Create buildings, floors, and actual floor maps',
      'Manage individual desk inventory & categories',
      'Set availability, operating hours, and INR prices',
      'Manage bookings and QR entry/exit verification',
      'Track commissions, payouts, and performance',
    ],
    ctaLabel: 'List Your Space',
    ctaTo: '/register?intent=provider',
    ctaVariant: 'navy' as const,
  },
];

const COMPANY_CAPABILITIES = [
  'One company account across both marketplaces',
  'Multiple authorised team members',
  'Separate recruiter & HR permissions',
  'Dedicated facilities & workspace permissions',
  'Multiple office branches under one entity',
  'Unused office space management & listing',
  'Combined recruitment & workspace analytics',
  'Corporate workspace benefits for staff',
];

function ShimmerBar({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-lg bg-cream-200 ${className}`}>
      <motion.div
        className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent"
        animate={{ translateX: ['-100%', '100%'] }}
        transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}

export function LandingPage() {
  const [workspaces, setWorkspaces] = useState<FeaturedWorkspace[]>([]);
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true);
  const [selectedDeskId, setSelectedDeskId] = useState<string>('D-01');
  const [inviteStatus, setInviteStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    setLoadingWorkspaces(true);
    apiRequest<{ workspaces: FeaturedWorkspace[] }>('/public/workspaces/featured')
      .then((res) => setWorkspaces(res.workspaces || []))
      .catch(() => {})
      .finally(() => setLoadingWorkspaces(false));
  }, []);

  const selectedDesk = PREVIEW_DESKS.find((d) => d.id === selectedDeskId) ?? PREVIEW_DESKS[0];

  const previewFaqs = [
    {
      q: 'Is candidate registration free?',
      a: 'Yes. Essential profile setup, visibility controls, opportunity discovery, and interview responses stay ₹0 forever.',
    },
    {
      q: 'Do I need separate accounts for Recruitment and DeskShare?',
      a: 'No. One WORKVERSE account covers both marketplaces while keeping recruitment privacy strictly separated from workspace bookings.',
    },
    {
      q: 'Are payments, SMS OTP, or camera QR scanning live right now?',
      a: 'Not yet. In the current launch preview, DeskShare payments and refunds are simulated and clearly labelled DEMO — no live card charges occur.',
    },
    {
      q: 'Which cities are currently supported?',
      a: 'Phase 1 is intentionally focused on Mumbai, Navi Mumbai, and Pune so supply, verification, and floor-map accuracy stay dependable.',
    },
  ];

  return (
    <div className="space-y-10 overflow-x-clip pb-24 sm:space-y-14 sm:pb-16 lg:space-y-16">
      <div>
        {/* SECTION 01 — HERO */}
        <section className="relative isolate mx-auto w-full max-w-7xl overflow-hidden px-4 pb-8 pt-6 sm:px-6 sm:pb-10 sm:pt-8 lg:overflow-visible lg:px-8 lg:pb-12 lg:pt-10">
        <div className="grid min-w-0 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="relative min-w-0 space-y-4 sm:space-y-6 lg:col-span-6">
            <HeroBackdropTree className="pointer-events-none absolute left-1/2 top-2 -z-10 h-[270px] w-[240px] -translate-x-1/2 opacity-35 sm:-left-6 sm:top-[-40px] sm:h-[420px] sm:w-[370px] sm:translate-x-0 sm:opacity-90 lg:-top-12 lg:h-[460px] lg:w-[400px]" />
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border-2 border-ink bg-sticky px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-ink shadow-brutal-sm sm:px-3.5 sm:text-[11px] sm:tracking-wider"
            >
              <Sparkles className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
              <span className="sm:hidden">Work · Space · Next Opportunity</span>
              <span className="hidden sm:inline">Your Work. Your Space. Your Next Opportunity.</span>
            </motion.div>

            <h1 className="w-full break-words font-display text-[28px] font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[54px]">
              <TextReveal text="One platform. Two marketplaces. A smarter way to work." />
            </h1>

            {/* Mobile-only Hero Visual Showcase (above the fold!) */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.16, ease: EASE_OUT }}
              className="overflow-hidden rounded-2xl border-2 border-ink bg-cream-50 shadow-brutal-sm lg:hidden"
            >
              <div className="relative aspect-[16/9] overflow-hidden border-b-2 border-ink">
                <img
                  src="/images/deskshare-hero.jpg"
                  alt="Modern sunlit coworking workspace floor"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full border-2 border-ink bg-sticky px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-ink shadow-brutal-sm">
                  DeskShare · ₹290/day
                </span>
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-ink shadow-brutal-sm">
                  <Briefcase className="h-3 w-3" /> Direct Invites
                </span>
              </div>
              <div className="grid grid-cols-2 divide-x-2 divide-ink bg-white text-[11px] font-extrabold text-ink">
                <div className="flex items-center gap-2 px-3 py-2">
                  <img
                    src="/images/recruitment-hero.jpg"
                    alt="Candidate profile"
                    className="h-7 w-7 shrink-0 rounded-lg border border-ink object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[10px] text-slate-500">Hiring</p>
                    <p className="truncate">₹9–13 LPA</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-3 py-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-ink bg-sticky">
                    <QrCode className="h-4 w-4 text-ink" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] text-slate-500">Floor Map</p>
                    <p className="truncate">QR Desk Pass</p>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.46, delay: 0.22, ease: EASE_OUT }}
              className="max-w-xl text-sm leading-relaxed text-navy-700 sm:text-lg"
            >
              Reverse recruitment meets flexible workspaces across{' '}
              <strong>Mumbai, Navi Mumbai, and Pune</strong>.
              <span className="hidden sm:inline">
                {' '}One account connecting verified hiring teams with exact, bookable office desks.
              </span>
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.46, delay: 0.3, ease: EASE_OUT }}
              className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3"
            >
              <Link to="/talent" className="w-full sm:w-auto">
                <Button variant="sticky" size="lg" className="w-full sm:w-auto">
                  Explore Opportunities <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
                <Link to="/workspaces" className="w-full sm:w-auto">
                  <Button variant="default" size="default" className="h-11 w-full px-3 text-xs sm:h-12 sm:w-auto sm:px-6 sm:text-base">
                    Find a Workspace
                  </Button>
                </Link>
                <Link to="/register?intent=provider" className="w-full sm:w-auto">
                  <Button variant="outline" size="default" className="h-11 w-full px-3 text-xs sm:h-12 sm:w-auto sm:px-6 sm:text-base">
                    List Your Space
                  </Button>
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.38 }}
              className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] font-bold text-slate-600 sm:gap-x-5 sm:text-xs"
            >
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 sm:h-4 sm:w-4" /> ₹0 for Candidates
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 sm:h-4 sm:w-4" /> ₹0 Launch Fee
              </span>
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3.5 w-3.5 text-cobalt sm:h-4 sm:w-4" /> Privacy-Separated
              </span>
            </motion.div>
          </div>

          {/* Interconnected Visual Composition (Desktop) */}
          <div className="relative hidden min-w-0 lg:col-span-6 lg:block">
            <div className="relative mx-auto max-w-xl">
              {/* Top editorial workspace image */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.14, ease: EASE_OUT }}
                className="overflow-hidden rounded-2xl border-2 border-ink bg-cream-50 shadow-brutal-sm sm:rounded-3xl sm:shadow-brutal"
              >
                <div className="relative aspect-[16/9] overflow-hidden border-b-2 border-ink">
                  <img
                    src="/images/deskshare-hero.jpg"
                    alt="Modern sunlit coworking workspace floor"
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                  <span className="absolute left-3 top-3 rounded-full border-2 border-ink bg-sticky px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-ink shadow-brutal-sm">
                    DeskShare · Editorial Visual
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Illustrative Desk Pass
                    </p>
                    <p className="font-display text-sm font-extrabold text-ink">
                      Desk D-04 · Quiet Window Zone · Mumbai
                    </p>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-cream-100">
                    <QrCode className="h-5 w-5 text-ink" />
                  </div>
                </div>
              </motion.div>

              {/* Connecting animated line between marketplaces */}
              <div className="relative -my-2 hidden justify-center sm:flex">
                <svg
                  viewBox="0 0 120 44"
                  className="h-11 w-32 text-cobalt"
                  fill="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M60 0 V44"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeDasharray="6 6"
                    initial={{ pathLength: 0, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.8, delay: 0.4, ease: EASE_OUT }}
                  />
                  <motion.circle
                    cx="60"
                    cy="22"
                    r="6"
                    fill="#FFD43B"
                    stroke="#101828"
                    strokeWidth="2.5"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.35, delay: 0.55 }}
                  />
                </svg>
              </div>

              {/* Bottom editorial recruitment card */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.28, ease: EASE_OUT }}
                className="hidden gap-3 rounded-2xl border-2 border-ink bg-cream-50 p-3 shadow-brutal-sm sm:grid sm:grid-cols-12 sm:items-center sm:rounded-3xl sm:shadow-brutal"
              >
                <div className="overflow-hidden rounded-2xl border-2 border-ink sm:col-span-5">
                  <img
                    src="/images/recruitment-hero.jpg"
                    alt="Software engineer reviewing interview invitation"
                    className="aspect-[16/10] h-full w-full object-cover sm:aspect-[4/3]"
                  />
                </div>
                <div className="space-y-2 p-1 sm:col-span-7">
                  <span className="inline-block rounded-full border border-ink bg-mint px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink">
                    Reverse Recruitment · Illustrative
                  </span>
                  <p className="font-display text-base font-extrabold leading-snug text-ink">
                    Direct interview invitation · Product Engineer (₹9–13 LPA)
                  </p>
                  <p className="text-xs leading-relaxed text-navy-700">
                    Companies reach out only when your visibility allows it — no mass cold applying.
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      <HubMarquee />

      <SeasonalBanner />
      </div>

      {/* SECTION 02 — TWO CONNECTED MARKETPLACES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <Badge variant="cobalt">The Ecosystem</Badge>
          <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
            More than a job platform. More than a workspace app.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy-700 sm:text-base">
            One account unlocks two equal marketplaces — built to work together without mixing your
            private career data and your physical workspace bookings.
          </p>
        </FadeUp>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <FadeUp delay={0.06} className="lg:col-span-5">
            <LiftCard className="h-full">
              <Card className="flex h-full flex-col justify-between bg-sticky p-5 sm:p-7">
                <div>
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-cream-50 shadow-brutal-sm">
                    <Briefcase className="h-5 w-5 text-ink" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-extrabold text-ink">
                    Reverse Recruitment
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink">
                    Build your profile once, set your salary band (₹ LPA) and visibility mode, and
                    let verified teams send structured interview invitations directly to you.
                  </p>
                </div>
                <Link to="/talent" className="mt-6 inline-block">
                  <Button variant="navy" size="sm">
                    Explore Talent &amp; Roles →
                  </Button>
                </Link>
              </Card>
            </LiftCard>
          </FadeUp>

          {/* Animated Ecosystem Bridge */}
          <FadeUp delay={0.12} className="flex items-center justify-center lg:col-span-2">
            <div className="flex w-full flex-row items-center justify-center gap-3 rounded-2xl border-2 border-ink bg-cream-50 p-4 shadow-brutal-sm lg:flex-col lg:py-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-mint text-ink">
                <Layers className="h-5 w-5" />
              </div>
              <div className="text-left lg:text-center">
                <p className="font-display text-xs font-extrabold uppercase tracking-wider text-ink">
                  One Account
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-600">
                  Shared login, separate privacy
                </p>
              </div>
            </div>
          </FadeUp>

          <FadeUp delay={0.18} className="lg:col-span-5">
            <LiftCard className="h-full">
              <Card className="flex h-full flex-col justify-between bg-cobalt p-5 text-white sm:p-7">
                <div>
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-sticky shadow-brutal-sm">
                    <Building2 className="h-5 w-5 text-ink" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl font-extrabold">
                    DeskShare Workspaces
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-blue-100">
                    Browse spare office desks, quiet pods, and meeting rooms on real floor maps.
                    Server-checked slot locks prevent double bookings.
                  </p>
                </div>
                <Link to="/workspaces" className="mt-6 inline-block">
                  <Button variant="sticky" size="sm">
                    Find a Workspace →
                  </Button>
                </Link>
              </Card>
            </LiftCard>
          </FadeUp>
        </div>
      </section>

      {/* SECTION 03 — REVERSE RECRUITMENT PREVIEW */}
      <section className="mx-auto hidden max-w-7xl px-4 sm:px-6 md:block lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <FadeUp className="space-y-4 lg:col-span-5">
            <Badge className="bg-sticky text-ink">Reverse Recruitment</Badge>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Skip the black hole of job applications.
            </h2>
            <p className="text-sm leading-relaxed text-navy-700 sm:text-base">
              You decide who sees your profile. Verified employers filter by skills, city, and
              expected CTC — then send structured invites with clear role and slot details.
            </p>
            <ul className="space-y-2.5 text-sm font-semibold text-ink">
              <li className="flex items-start gap-2">
                <Eye className="mt-0.5 h-4 w-4 shrink-0 text-cobalt" />
                Visibility modes: <code className="rounded bg-cream-200 px-1 text-xs">PUBLIC</code>,{' '}
                <code className="rounded bg-cream-200 px-1 text-xs">COMPANIES_ONLY</code>, or{' '}
                <code className="rounded bg-cream-200 px-1 text-xs">PRIVATE</code>.
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cobalt" />
                Recruiters never see your DeskShare booking locations or personal schedule.
              </li>
            </ul>
            <Link to="/register?intent=candidate" className="inline-block pt-2">
              <Button variant="navy" size="sm">
                Create Free Candidate Profile →
              </Button>
            </Link>
          </FadeUp>

          {/* Interactive Illustrative Invitation Card */}
          <FadeUp delay={0.1} className="lg:col-span-7">
            <Card className="bg-cream-50 p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/25 pb-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Illustrative Invitation Preview
                  </span>
                  <h3 className="font-display text-xl font-extrabold text-ink">
                    Frontend Engineer · Hybrid (Andheri East, Mumbai)
                  </h3>
                </div>
                <span className="rounded-full border-2 border-ink bg-sticky px-3 py-1 text-xs font-extrabold text-ink">
                  ₹10–14 LPA
                </span>
              </div>

              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl border-2 border-ink bg-white p-3">
                  <p className="font-bold text-slate-500">Proposed Slot</p>
                  <p className="mt-0.5 font-extrabold text-ink">Thu · 11:00–11:45 IST</p>
                </div>
                <div className="rounded-xl border-2 border-ink bg-white p-3">
                  <p className="font-bold text-slate-500">Interview Format</p>
                  <p className="mt-0.5 font-extrabold text-ink">In-person / Remote</p>
                </div>
                <div className="rounded-xl border-2 border-ink bg-white p-3">
                  <p className="font-bold text-slate-500">Status</p>
                  <p className="mt-0.5 font-extrabold uppercase text-cobalt">{inviteStatus}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={inviteStatus === 'accepted' ? 'accent' : 'navy'}
                    size="sm"
                    onClick={() => setInviteStatus('accepted')}
                  >
                    Accept Invite
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInviteStatus('declined')}
                  >
                    Decline
                  </Button>
                  {inviteStatus !== 'pending' && (
                    <button
                      type="button"
                      onClick={() => setInviteStatus('pending')}
                      className="text-xs font-bold text-slate-500 underline"
                    >
                      Reset preview
                    </button>
                  )}
                </div>
                {inviteStatus === 'accepted' && (
                  <Link
                    to="/workspaces"
                    className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-sticky px-3 py-1 text-xs font-extrabold text-ink shadow-brutal-sm"
                  >
                    <MapPin className="h-3.5 w-3.5" /> Prep desk nearby →
                  </Link>
                )}
              </div>
            </Card>
          </FadeUp>
        </div>
      </section>

      {/* SECTION 04 — DESKSHARE & FLOOR MAP PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="cobalt">DeskShare · Live DB &amp; Interactive Floor Map</Badge>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Pick the exact desk, not just a city pin.
              </h2>
            </div>
            <Link to="/workspaces">
              <Button variant="outline" size="sm">View All Workspaces →</Button>
            </Link>
          </div>
        </FadeUp>

        <div className="mt-7 grid gap-6 lg:grid-cols-12">
          {/* Interactive Floor Map Preview */}
          <FadeUp className="hidden md:block lg:col-span-5">
            <Card className="h-full bg-cream-50 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Illustrative Floor Map Preview
                  </p>
                  <h3 className="font-display text-lg font-extrabold text-ink">
                    3rd Floor · Click a Desk
                  </h3>
                </div>
                <span className="rounded-full border border-ink bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-ink">
                  Demo Layout
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5 rounded-2xl border-2 border-ink bg-cream-100 p-3">
                {PREVIEW_DESKS.map((desk) => {
                  const isSelected = desk.id === selectedDesk.id;
                  const statusClass =
                    desk.status === 'booked'
                      ? 'bg-slate-200 text-slate-500 border-slate-400'
                      : desk.status === 'hold'
                        ? 'bg-sticky/60 text-ink border-ink'
                        : isSelected
                          ? 'bg-cobalt text-white border-ink shadow-brutal-sm'
                          : 'bg-white text-ink border-ink hover:bg-sticky/40';
                  return (
                    <button
                      key={desk.id}
                      type="button"
                      onClick={() => setSelectedDeskId(desk.id)}
                      className={`rounded-xl border-2 p-2.5 text-left transition-all ${statusClass}`}
                    >
                      <p className="font-display text-xs font-extrabold">{desk.id}</p>
                      <p className="mt-0.5 text-[10px] font-bold uppercase opacity-80">
                        {desk.status}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-bold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-ink bg-white" /> Available
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-ink bg-sticky" /> Checkout Hold
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-slate-400 bg-slate-200" /> Booked
                </span>
              </div>

              <div className="mt-4 rounded-xl border-2 border-ink bg-white p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-extrabold text-ink">
                    {selectedDesk.id} · {selectedDesk.type}
                  </p>
                  <span className="rounded-lg border border-ink bg-sticky px-2 py-0.5 font-extrabold text-ink">
                    ₹{selectedDesk.price}/day
                  </span>
                </div>
                <p className="mt-1 font-semibold text-slate-600">{selectedDesk.zone}</p>
                <p className="mt-0.5 text-slate-500">{selectedDesk.perks}</p>
              </div>
            </Card>
          </FadeUp>

          {/* Live Featured Workspaces from DB */}
          <div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:col-span-7">
            {loadingWorkspaces ? (
              [0, 1].map((idx) => (
                <Card key={idx} className="flex flex-col justify-between p-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 space-y-2">
                        <ShimmerBar className="h-5 w-2/3" />
                        <ShimmerBar className="h-3.5 w-4/5" />
                      </div>
                      <ShimmerBar className="h-6 w-20 shrink-0" />
                    </div>
                    <ShimmerBar className="h-3.5 w-1/3" />
                    <div className="flex gap-2 pt-1">
                      <ShimmerBar className="h-5 w-16 rounded-full" />
                      <ShimmerBar className="h-5 w-20 rounded-full" />
                      <ShimmerBar className="h-5 w-14 rounded-full" />
                    </div>
                  </div>
                  <ShimmerBar className="mt-5 h-9 w-full rounded-xl" />
                </Card>
              ))
            ) : workspaces.length === 0 ? (
              <Card className="flex items-center justify-center p-8 text-sm text-slate-600 sm:col-span-2">
                No published workspaces loaded yet. Visit DeskShare to explore or sign in as a provider.
              </Card>
            ) : (
              workspaces.map((ws, idx) => (
                <FadeUp key={ws.id} delay={0.05 * idx}>
                  <LiftCard className="h-full">
                    <Card className="flex h-full flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate font-display text-lg font-extrabold text-ink">
                              {ws.name}
                            </h3>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                              <MapPin className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{ws.address}, {ws.city}</span>
                            </p>
                          </div>
                          <span className="shrink-0 rounded-lg border-2 border-ink bg-sticky px-2 py-0.5 text-xs font-extrabold text-ink">
                            {formatCurrency(ws.minPricePerDay || 290, 'INR')}/day
                          </span>
                        </div>
                        <p className="mt-3 flex items-center gap-1 text-xs font-bold text-ink">
                          <Star className="h-3.5 w-3.5 text-amber-500" />
                          {ws.reviewCount > 0 && ws.rating !== null
                            ? `${ws.rating} (${ws.reviewCount} verified reviews)`
                            : 'New Listing'}
                        </p>
                        {ws.facilities?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {ws.facilities.slice(0, 3).map((fac) => (
                              <span
                                key={fac}
                                className="rounded-full border border-ink/30 bg-cream-100 px-2 py-0.5 text-[10px] font-bold text-ink"
                              >
                                {fac}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <Link to={`/workspaces/${ws.id}`} className="mt-4 block">
                        <Button variant="navy" size="sm" className="w-full">
                          Check Floor Map &amp; Book →
                        </Button>
                      </Link>
                    </Card>
                  </LiftCard>
                </FadeUp>
              ))
            )}
          </div>
        </div>
      </section>

      {/* SECTION 05 — HORIZONTAL BOOKING TIMELINE */}
      <section className="mx-auto hidden max-w-7xl px-4 sm:px-6 md:block lg:px-8">
        <FadeUp>
          <Badge className="bg-mint text-ink">DeskShare Flow</Badge>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
            Discover → Select → Review → Book → Enter → Work → Exit
          </h2>
        </FadeUp>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
          {BOOKING_TIMELINE.map((item, idx) => (
            <FadeUp key={item.step} delay={idx * 0.04}>
              <div className="flex h-full flex-col rounded-2xl border-2 border-ink bg-cream-50 p-4 shadow-brutal-sm">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-extrabold text-cobalt">
                    {item.step}
                  </span>
                  <item.icon className="h-4 w-4 text-ink" />
                </div>
                <p className="mt-2.5 font-display text-sm font-extrabold text-ink">{item.label}</p>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">{item.desc}</p>
              </div>
            </FadeUp>
          ))}
        </div>
      </section>

      {/* SECTION 06 — TWO MARKETPLACES + SHARED COMPANY CAPABILITIES */}
      <section className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <Badge className="bg-sticky text-ink">Choose Your Journey</Badge>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Two clear marketplaces. One connected account.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy-700 sm:text-base">
            Every journey sits inside the marketplace where it belongs — with zero overlapping
            roles and no cluttered grid.
          </p>
        </FadeUp>

        {/* MARKETPLACE A — REVERSE RECRUITMENT */}
        <div className="space-y-5">
          <FadeUp>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-sticky shadow-brutal-sm">
                  <Briefcase className="h-5 w-5 text-ink" />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Marketplace A · Reverse Recruitment
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-ink">
                    Find talent. Discover opportunities.
                  </h3>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-cream-50 px-3 py-1 text-[11px] font-extrabold text-ink">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                </span>
                Consent-Based Hiring
              </span>
            </div>
          </FadeUp>

          <div className="grid gap-6 md:grid-cols-2">
            {RECRUITMENT_JOURNEYS.map((journey, idx) => (
              <FadeUp key={journey.id} delay={idx * 0.08}>
                <LiftCard className="h-full">
                  <Card className="flex h-full flex-col justify-between bg-cream-50 p-6 sm:p-7">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-xs font-extrabold text-ink shadow-brutal-sm">
                            {journey.code}
                          </span>
                          <journey.icon className="h-5 w-5 text-ink" />
                        </div>
                        <Badge className={journey.badgeClass}>{journey.badge}</Badge>
                      </div>

                      <h4 className="mt-4 font-display text-2xl font-extrabold text-ink">
                        {journey.title}
                      </h4>
                      <p className="mt-0.5 text-xs font-bold text-slate-600">{journey.subtitle}</p>

                      {/* Mini Visual Preview */}
                      {journey.id === 'candidates' ? (
                        <div className="mt-4 rounded-xl border-2 border-ink bg-white p-3.5 text-xs shadow-brutal-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-extrabold text-ink">
                              Candidate Profile Preview
                            </span>
                            <span className="rounded-full border border-ink bg-mint px-2 py-0.5 text-[10px] font-extrabold text-ink">
                              COMPANIES_ONLY
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {['React', 'TypeScript', '₹10–14 LPA', '30 Days Notice'].map((chip) => (
                              <span
                                key={chip}
                                className="rounded-md border border-ink/25 bg-cream-100 px-2 py-0.5 text-[10px] font-bold text-ink"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 rounded-xl border-2 border-ink bg-white p-3.5 text-xs shadow-brutal-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-extrabold text-ink">
                              Talent Discovery Interface
                            </span>
                            <span className="rounded-full border border-ink bg-sticky px-2 py-0.5 text-[10px] font-extrabold text-ink">
                              Shortlist · Invite
                            </span>
                          </div>
                          <div className="mt-2 grid grid-cols-3 gap-1.5">
                            {['Skills Match', 'Verified Org', 'Slot Pipeline'].map((label) => (
                              <div
                                key={label}
                                className="rounded-md border border-ink/20 bg-cream-50 px-2 py-1 text-center text-[10px] font-bold text-navy-700"
                              >
                                {label}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-navy-700 sm:mt-5 sm:text-sm">
                        {journey.points.map((pt, ptIdx) => (
                          <li key={pt} className={`items-start gap-2 ${ptIdx >= 3 ? 'hidden sm:flex' : 'flex'}`}>
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link to={journey.ctaTo} className="mt-6 block">
                      <Button variant={journey.ctaVariant} size="default" className="w-full">
                        {journey.ctaLabel} <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </Card>
                </LiftCard>
              </FadeUp>
            ))}
          </div>
        </div>

        {/* CLEAR VISUAL DIVIDER / TRANSITION */}
        <FadeUp>
          <div className="relative flex items-center justify-center py-2">
            <div className="h-0.5 w-full bg-ink/20" />
            <motion.div
              whileHover={{ scale: 1.04 }}
              className="absolute inline-flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-full border-2 border-ink bg-sticky px-3 py-1 text-center text-[10px] font-extrabold uppercase tracking-wide text-ink shadow-brutal-sm sm:gap-2 sm:px-4 sm:py-1.5 sm:text-[11px] sm:tracking-wider"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">One Account · Separate Privacy</span>
            </motion.div>
          </div>
        </FadeUp>

        {/* MARKETPLACE B — DESKSHARE */}
        <div className="space-y-5">
          <FadeUp>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-cobalt pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-cobalt text-white shadow-brutal-sm">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-cobalt">
                    Marketplace B · DeskShare
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-ink">
                    Find space. Share space.
                  </h3>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-cream-50 px-3 py-1 text-[11px] font-extrabold text-ink">
                <QrCode className="h-3.5 w-3.5 text-cobalt" />
                Real Floor Maps &amp; Slot Locks
              </span>
            </div>
          </FadeUp>

          <div className="grid gap-6 md:grid-cols-2">
            {DESKSHARE_JOURNEYS.map((journey, idx) => (
              <FadeUp key={journey.id} delay={idx * 0.08}>
                <LiftCard className="h-full">
                  <Card className="flex h-full flex-col justify-between bg-cream-50 p-6 sm:p-7">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-cobalt text-xs font-extrabold text-white shadow-brutal-sm">
                            {journey.code}
                          </span>
                          <journey.icon className="h-5 w-5 text-ink" />
                        </div>
                        <Badge className={journey.badgeClass}>{journey.badge}</Badge>
                      </div>

                      <h4 className="mt-4 font-display text-2xl font-extrabold text-ink">
                        {journey.title}
                      </h4>
                      <p className="mt-0.5 text-xs font-bold text-slate-600">{journey.subtitle}</p>

                      {/* Mini Visual Preview */}
                      {journey.id === 'customers' ? (
                        <div className="mt-4 rounded-xl border-2 border-ink bg-white p-3.5 text-xs shadow-brutal-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-extrabold text-ink">
                              Office Floor Map Preview
                            </span>
                            <span className="text-[10px] font-bold text-cobalt">
                              Pick Desk · QR Pass
                            </span>
                          </div>
                          <div className="mt-2 grid grid-cols-4 gap-1.5">
                            {[
                              { id: 'D1', cls: 'bg-white border-ink text-ink' },
                              { id: 'D2', cls: 'bg-cobalt border-ink text-white' },
                              { id: 'D3', cls: 'bg-sticky/70 border-ink text-ink' },
                              { id: 'D4', cls: 'bg-slate-200 border-slate-400 text-slate-500' },
                            ].map((seat) => (
                              <div
                                key={seat.id}
                                className={`rounded-md border-2 py-1 text-center text-[10px] font-extrabold ${seat.cls}`}
                              >
                                {seat.id}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 rounded-xl border-2 border-ink bg-white p-3.5 text-xs shadow-brutal-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-extrabold text-ink">
                              Inventory Management Preview
                            </span>
                            <span className="rounded-full border border-ink bg-sticky px-2 py-0.5 text-[10px] font-extrabold text-ink">
                              10% Launch Rate
                            </span>
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-ink/20 bg-cream-50 px-2.5 py-1.5 text-[10px] font-bold text-ink">
                            <span>Floor 3 · 8 Desks Mapped</span>
                            <span className="text-emerald-700">Live Sync</span>
                          </div>
                        </div>
                      )}

                      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-navy-700 sm:mt-5 sm:text-sm">
                        {journey.points.map((pt, ptIdx) => (
                          <li key={pt} className={`items-start gap-2 ${ptIdx >= 3 ? 'hidden sm:flex' : 'flex'}`}>
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cobalt" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link to={journey.ctaTo} className="mt-6 block">
                      <Button variant={journey.ctaVariant} size="default" className="w-full">
                        {journey.ctaLabel} <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </Card>
                </LiftCard>
              </FadeUp>
            ))}
          </div>
        </div>

        {/* SHARED COMPANY ACCOUNTS — FULL-WIDTH ECOSYSTEM SECTION */}
        <FadeUp delay={0.1} className="hidden md:block">
          <div className="overflow-hidden rounded-3xl border-2 border-ink bg-ink p-7 text-cream-50 shadow-brutal sm:p-9">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-sticky/60 bg-sticky px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-ink">
                  <Users className="h-3.5 w-3.5" /> Shared Organisational Layer
                </div>
                <h3 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Company Accounts: One Organisation, Authorised Capabilities.
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  Companies are organisations — not a competing marketplace audience. A single
                  verified company account can enable <strong>Reverse Recruitment</strong>,{' '}
                  <strong>DeskShare Provider</strong>, or both depending on authorised permissions.
                </p>
                <div className="rounded-xl border border-slate-700 bg-slate-900/90 p-3.5 text-xs font-semibold text-amber-200">
                  Recruiter and workspace-provider access are never granted automatically just
                  because a company account exists — each capability requires explicit authorised
                  role setup and verification.
                </div>
                <Link to="/register?intent=company" className="inline-block pt-1">
                  <Button variant="sticky" size="default">
                    Set Up Company Account <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
                {COMPANY_CAPABILITIES.map((cap, idx) => (
                  <motion.div
                    key={cap}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.35, delay: idx * 0.04, ease: EASE_OUT }}
                    className="flex items-start gap-2.5 rounded-2xl border border-slate-700 bg-slate-900/80 p-3.5 text-xs font-semibold text-cream-100"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
                    <span>{cap}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </FadeUp>
      </section>

      {/* SECTION 07 — TRUST & SAFETY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-ink">
            Clear rules before every action.
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: 'No Double Bookings',
                desc: 'Serializable server-side overlap & buffer checks on every reservation.',
              },
              {
                icon: Lock,
                title: 'Strict Privacy Split',
                desc: 'Recruiters never see DeskShare bookings; hosts never see resumes or salaries.',
              },
              {
                icon: CheckCircle2,
                title: 'Company Verification',
                desc: 'Company-only candidate profiles are restricted to verified members.',
              },
              {
                icon: QrCode,
                title: 'Access & Evidence',
                desc: 'Entry/exit check-in codes, grace period tracking & condition records.',
              },
            ].map((item) => (
              <Card key={item.title} className="min-w-0 p-4 sm:p-5">
                <item.icon className="h-5 w-5 text-cobalt" />
                <h3 className="mt-3 font-display text-base font-extrabold text-ink">
                  {item.title}
                </h3>
                <p className="mt-1 break-words text-xs leading-relaxed text-navy-700">{item.desc}</p>
              </Card>
            ))}
          </div>
        </FadeUp>
      </section>

      {/* SECTION 08 — PRICING PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge>Launch Pricing · Excl. 18% GST</Badge>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
                Simple launch pricing in INR.
              </h2>
            </div>
            <Link to="/pricing">
              <Button variant="outline" size="sm">Compare All Plans →</Button>
            </Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              {
                name: 'Candidate Core',
                price: '₹0',
                sub: 'Free forever · full privacy controls & direct invites',
              },
              {
                name: 'Recruiter Starter',
                price: '₹1,999/mo',
                sub: '+ 18% GST · 3 active roles · 30 invites/mo',
              },
              {
                name: 'Provider Commission',
                price: '10%',
                sub: '₹0 upfront · ₹0 customer launch booking fee',
              },
            ].map((p) => (
              <LiftCard key={p.name}>
                <Card className="p-6">
                  <p className="font-display text-lg font-extrabold text-ink">{p.name}</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-cobalt">{p.price}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-600">{p.sub}</p>
                </Card>
              </LiftCard>
            ))}
          </div>
        </FadeUp>
      </section>

      {/* SECTION 09 — FAQ + FINAL CTA */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <h2 className="font-display text-2xl font-extrabold text-ink">Straight answers</h2>
          <div className="mt-4 space-y-2.5">
            {previewFaqs.map((f, idx) => (
              <div key={f.q} className="overflow-hidden rounded-xl border-2 border-ink bg-white shadow-brutal-sm">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between p-4 text-left text-sm font-bold text-ink hover:bg-cream-50"
                >
                  <span>{f.q}</span>
                  <span className="ml-3 font-display text-lg leading-none">
                    {openFaq === idx ? '−' : '+'}
                  </span>
                </button>
                <AnimatedAccordionBody isOpen={openFaq === idx}>
                  <p className="border-t border-ink/15 px-4 py-3 text-sm leading-relaxed text-navy-700">
                    {f.a}
                  </p>
                </AnimatedAccordionBody>
              </div>
            ))}
          </div>
        </FadeUp>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <div className="rounded-3xl border-2 border-ink bg-sticky p-9 text-center shadow-brutal sm:p-12">
            <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
              Start with one account.
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-ink sm:text-base">
              Whether you&apos;re looking for your next interview, hiring your next engineer, or
              booking a quiet desk in Mumbai, Navi Mumbai, or Pune — start in one connected place.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/register">
                <Button variant="navy" size="lg">Get Started Free</Button>
              </Link>
              <Link to="/how-it-works">
                <Button variant="outline" size="lg">See How It Works</Button>
              </Link>
            </div>
          </div>
        </FadeUp>
      </section>
    </div>
  );
}
