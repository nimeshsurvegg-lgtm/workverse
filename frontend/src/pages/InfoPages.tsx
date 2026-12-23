import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  HelpCircle,
  Layers,
  Lock,
  MapPin,
  QrCode,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import {
  AnimatedAccordionBody,
  FadeUp,
  LiftCard,
  TextReveal,
} from '@/components/MotionPrimitives';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Badge className="bg-sticky text-ink">About WORKVERSE</Badge>
          <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl">
            <TextReveal text="Work is changing. The way we connect to it should change too." />
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-navy-700">
            WORKVERSE brings two everyday needs — finding the right opportunity and finding a
            dependable place to work — into one calm, structured ecosystem focused on{' '}
            <strong>Mumbai, Navi Mumbai, and Pune</strong>.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/how-it-works">
              <Button variant="sticky">
                Explore How It Works <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/pricing">
              <Button variant="outline">View Launch Pricing</Button>
            </Link>
          </div>
        </div>
        <FadeUp delay={0.12} className="lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border-2 border-ink bg-cream-50 shadow-brutal">
            <img
              src="/images/deskshare-hero.jpg"
              alt="Flexible sunlit workspace interior"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="border-t-2 border-ink p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Emerging Startup · Honest Scope
              </p>
              <p className="mt-0.5 text-xs font-bold text-ink">
                No fabricated traction, awards, or investor logos. Phase 1 density comes first.
              </p>
            </div>
          </div>
        </FadeUp>
      </section>

      {/* Our perspective / Why WORKVERSE */}
      <FadeUp>
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Our perspective &amp; why WORKVERSE exists
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                title: 'Application fatigue is broken',
                desc: 'Candidates send hundreds of resumes into black holes. Reverse Recruitment reverses that: verified employers invite opt-in candidates with clear role and salary bands.',
              },
              {
                title: 'Unused desks sit idle every day',
                desc: 'Hybrid schedules leave quality office seats empty. DeskShare lets companies and operators list spare desks on real floor maps with transparent hourly and daily rules.',
              },
              {
                title: 'One identity, separate privacy',
                desc: 'You should not need five accounts to manage your career and workspaces. WORKVERSE shares one login while strictly separating recruitment data from bookings.',
              },
            ].map((p) => (
              <LiftCard key={p.title}>
                <Card className="h-full p-6">
                  <h3 className="font-display text-lg font-extrabold text-ink">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-navy-700">{p.desc}</p>
                </Card>
              </LiftCard>
            ))}
          </div>
        </div>
      </FadeUp>

      {/* Mission & Vision */}
      <FadeUp>
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="bg-sticky p-7">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink/70">
              <Target className="h-4 w-4" /> Mission
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">
              Make opportunity discovery and flexible workspaces transparent and reliable.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              Replace guesswork with clear rules: visible salary ranges, explicit candidate
              privacy controls, real floor-map desk selection, and upfront INR pricing before every
              commitment.
            </p>
          </Card>
          <Card className="bg-cobalt p-7 text-white">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-200">
              <Compass className="h-4 w-4" /> Vision
            </div>
            <h2 className="mt-2 font-display text-2xl font-extrabold">
              A connected professional ecosystem built city by city.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">
              Start deep in Mumbai, Navi Mumbai, and Pune before expanding. Quality inventory,
              verified employers, and dependable rules matter more than chasing empty nationwide
              counts.
            </p>
          </Card>
        </div>
      </FadeUp>

      {/* Operating Principles */}
      <FadeUp>
        <Card className="bg-cream-50 p-7 sm:p-8">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-cobalt" />
            <h2 className="font-display text-2xl font-extrabold text-ink">
              Core Principles &amp; Responsible Platform
            </h2>
          </div>
          <div className="mt-5 grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Eye,
                label: 'Consent First',
                desc: 'Visibility controls (PUBLIC, COMPANIES_ONLY, PRIVATE) are enforced on the server, not hidden in UI.',
              },
              {
                icon: Lock,
                label: 'Strict Module Separation',
                desc: 'Employers cannot inspect DeskShare bookings. Workspace hosts cannot access resumes or salary bands.',
              },
              {
                icon: ShieldCheck,
                label: 'No Silent Demo Charges',
                desc: 'Prototype payments and refunds are always labelled DEMO. Real gateway billing requires explicit setup.',
              },
              {
                icon: CheckCircle2,
                label: 'Audit & Accountability',
                desc: 'Desk bookings, access check-ins, and status transitions record clear timestamps for dispute review.',
              },
            ].map((l) => (
              <div key={l.label} className="rounded-2xl border-2 border-ink bg-white p-4">
                <l.icon className="h-4 w-4 text-cobalt" />
                <p className="mt-2 font-display text-sm font-extrabold text-ink">{l.label}</p>
                <p className="mt-1 leading-relaxed text-slate-600">{l.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      </FadeUp>

      {/* City Focus */}
      <FadeUp>
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-700">
              <MapPin className="h-4 w-4" /> Phase 1 — Active Launch Focus
            </div>
            <h3 className="mt-2 font-display text-2xl font-extrabold text-ink">
              Mumbai, Navi Mumbai, Pune
            </h3>
            <p className="mt-1 text-sm text-navy-700">
              BKC, Lower Parel, Andheri East, Powai, Vashi, Airoli, Belapur, Hinjawadi, Kharadi,
              Baner, and Koregaon Park.
            </p>
          </Card>
          <Card className="bg-cream-100 p-6">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-600">
              <Compass className="h-4 w-4" /> Phase 2 — Planned
            </div>
            <h3 className="mt-2 font-display text-2xl font-extrabold text-ink">
              Bengaluru, Hyderabad, Delhi NCR
            </h3>
            <p className="mt-1 text-sm text-navy-700">
              Scheduled only after Phase 1 verification SLAs, inventory quality, and booking
              reliability targets are met.
            </p>
          </Card>
        </div>
      </FadeUp>

      {/* Final CTA */}
      <FadeUp>
        <div className="rounded-3xl border-2 border-ink bg-sticky p-9 text-center shadow-brutal">
          <h2 className="font-display text-3xl font-extrabold text-ink">
            Ready to explore the ecosystem?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink">
            Start with one free account — switch seamlessly between career opportunities and
            flexible workspaces whenever you need.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register">
              <Button variant="navy" size="lg">Create Free Account</Button>
            </Link>
            <Link to="/workspaces">
              <Button variant="outline" size="lg">Browse Workspaces</Button>
            </Link>
          </div>
        </div>
      </FadeUp>
    </div>
  );
}

type PersonaKey = 'candidates' | 'recruiters' | 'customers' | 'providers' | 'companies';

const PERSONAS: Record<
  PersonaKey,
  {
    label: string;
    icon: typeof Briefcase;
    summary: string;
    steps: { t: string; d: string }[];
    cta: string;
    ctaLabel: string;
  }
> = {
  candidates: {
    label: 'Candidates (11 Steps)',
    icon: Briefcase,
    summary: 'Control your profile visibility and receive direct interview invites instead of cold applying.',
    cta: '/register?intent=candidate',
    ctaLabel: 'Build Candidate Profile',
    steps: [
      { t: 'Create one account', d: 'Register once with email & password. Same account unlocks DeskShare later.' },
      { t: 'Select Candidate intent', d: 'Choose your active role context during onboarding.' },
      { t: 'Add core details', d: 'Headline, city (Mumbai/Navi Mumbai/Pune), and total experience.' },
      { t: 'List verified skills', d: 'Tag frameworks, tools, and domain strengths recruiters filter on.' },
      { t: 'Set CTC expectations', d: 'Specify expected salary band in ₹ LPA and notice period.' },
      { t: 'Attach portfolio & resume', d: 'Link GitHub/portfolio or upload resume inside your profile.' },
      { t: 'Choose visibility mode', d: 'Switch anytime between PUBLIC, COMPANIES_ONLY, or PRIVATE.' },
      { t: 'Receive structured invite', d: 'Review role scope, salary range, mode, and proposed slot.' },
      { t: 'Accept, decline, or reschedule', d: 'Respond directly without third-party spam calls.' },
      { t: 'Prep at a nearby desk', d: 'Optionally book a quiet DeskShare seat near the interview location.' },
      { t: 'Track interview history', d: 'Keep all invitations and outcomes organized in one timeline.' },
    ],
  },
  recruiters: {
    label: 'Recruiters (10 Steps)',
    icon: Sparkles,
    summary: 'Discover high-intent, opt-in talent and run a structured interview pipeline.',
    cta: '/register?intent=company',
    ctaLabel: 'Set Up Recruiter Account',
    steps: [
      { t: 'Create company account', d: 'Register under your business identity and email.' },
      { t: 'Complete verification', d: 'Submit company details to unlock COMPANIES_ONLY profiles.' },
      { t: 'Set role requirements', d: 'Define skills, experience range, city, and budget (₹ LPA).' },
      { t: 'Search opt-in talent', d: 'Filter visible candidates without scraping cold resumes.' },
      { t: 'Inspect full profile', d: 'Review projects, experience, notice period, and expectations.' },
      { t: 'Shortlist candidates', d: 'Organize promising profiles with private team notes.' },
      { t: 'Send structured invite', d: 'Include role title, salary band, format, and proposed slot.' },
      { t: 'Await candidate response', d: 'Get instant notifications when accepted, declined, or rescheduled.' },
      { t: 'Confirm interview slot', d: 'Lock time and share meeting link or office location.' },
      { t: 'Track hiring outcome', d: 'Move status through scheduled, completed, or closed stages.' },
    ],
  },
  customers: {
    label: 'Workspace Customers (17 Steps)',
    icon: Building2,
    summary: 'Find an exact desk on a real floor map, lock your slot, check in, and work with clarity.',
    cta: '/workspaces',
    ctaLabel: 'Browse DeskShare',
    steps: [
      { t: 'Open DeskShare search', d: 'Start from Homepage or DeskShare navigation.' },
      { t: 'Select Phase 1 city', d: 'Choose Mumbai, Navi Mumbai, or Pune.' },
      { t: 'Pick date & time slot', d: 'Hourly or full-day window within operating hours.' },
      { t: 'Filter by space type', d: 'Hot desk, ergonomic desk, cabin, or meeting room.' },
      { t: 'Compare amenities & price', d: 'Wi-Fi, power, quiet zone, and INR rates upfront.' },
      { t: 'Open workspace page', d: 'Inspect photos, address, rules, and cancellation policy.' },
      { t: 'Select building & floor', d: 'Switch floors if multiple levels are listed.' },
      { t: 'Inspect the floor map', d: 'See live available, held, and booked desk states.' },
      { t: 'Choose specific desk', d: 'Click your preferred desk number (e.g. D-04).' },
      { t: 'Verify live availability', d: 'Server checks overlaps and buffer times in real time.' },
      { t: 'Review full INR summary', d: 'Base rate + 18% GST + ₹0 launch convenience fee.' },
      { t: 'Place checkout hold', d: 'Short reservation hold protects your desk during checkout.' },
      { t: 'Complete payment (DEMO)', d: 'Prototype mode labels transactions DEMO — no live charge.' },
      { t: 'Receive booking pass', d: 'Unique booking ID and check-in code stored in dashboard.' },
      { t: 'Check in at reception', d: 'Provider verifies arrival time against booking window.' },
      { t: 'Work productively', d: 'Enjoy verified amenities for your reserved slot.' },
      { t: 'Check out & record state', d: 'Exit logged on time; review & receipts stay in history.' },
    ],
  },
  providers: {
    label: 'Workspace Providers (12 Steps)',
    icon: Users,
    summary: 'Turn unused office seats and meeting rooms into controlled, trackable bookings.',
    cta: '/register?intent=provider',
    ctaLabel: 'List Your Workspace',
    steps: [
      { t: 'Register provider profile', d: 'Use your existing WORKVERSE login or create a new one.' },
      { t: 'Submit business details', d: 'Address, operating hours, and contact verification info.' },
      { t: 'Create workspace listing', d: 'Add title, city, amenities, and clear house rules.' },
      { t: 'Add building & floor', d: 'Structure your physical layout accurately.' },
      { t: 'Plot desk inventory', d: 'Add desk numbers, categories, and coordinates on the floor map.' },
      { t: 'Set hourly & daily INR rates', d: 'Transparent pricing before publishing.' },
      { t: 'Configure buffer & grace mins', d: 'Prevent back-to-back clashes and define late-exit grace.' },
      { t: 'Set cancellation rules', d: 'Make refund windows visible before customer checkout.' },
      { t: 'Publish listing', d: 'Make validated desks discoverable on DeskShare.' },
      { t: 'Receive verified bookings', d: 'Serializable DB locks prevent overlapping reservations.' },
      { t: 'Verify entry & exit', d: 'Check in arriving guests and log timely checkouts.' },
      { t: 'Track earnings & issues', d: 'Monitor occupancy, commission (10% launch), and disputes.' },
    ],
  },
  companies: {
    label: 'Companies (8 Steps)',
    icon: CheckCircle2,
    summary: 'One corporate entity for hiring talent and monetizing spare office capacity.',
    cta: '/register?intent=company',
    ctaLabel: 'Set Up Company Account',
    steps: [
      { t: 'Create unified company profile', d: 'One organization powering both Recruitment and DeskShare.' },
      { t: 'Complete verification', d: 'Unlock verified recruiter badge and candidate visibility.' },
      { t: 'Invite HR & facility team', d: 'Keep hiring and desk-management permissions separate.' },
      { t: 'Start reverse recruitment', d: 'Shortlist candidates and send structured interview invites.' },
      { t: 'List unused office desks', d: 'Monetize spare capacity on days teams work remotely.' },
      { t: 'Set visitor & access rules', d: 'Protect restricted zones using clear floor-map boundaries.' },
      { t: 'Host interviews smoothly', d: 'Reserve quiet rooms or suggest nearby DeskShare spaces.' },
      { t: 'Review combined activity', d: 'Track hiring invites and workspace utilization in one portal.' },
    ],
  },
};

export function HowItWorksPage() {
  const [persona, setPersona] = useState<PersonaKey>('candidates');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoConflictAttempt, setDemoConflictAttempt] = useState(false);
  const [demoCheckedIn, setDemoCheckedIn] = useState(false);
  const [demoOverstayMins, setDemoOverstayMins] = useState(15);
  const current = PERSONAS[persona];

  const graceMins = 15;
  const chargeableMins = Math.max(0, demoOverstayMins - graceMins);
  const estLateFee = Math.ceil(chargeableMins / 30) * 75;

  const faqs = [
    {
      q: 'How does Reverse Recruitment enforce candidate privacy?',
      a: 'Visibility settings (PUBLIC, COMPANIES_ONLY, PRIVATE) and company checks are enforced directly on the backend query layer. Recruiters can never view your private DeskShare bookings.',
    },
    {
      q: 'How does DeskShare prevent double bookings?',
      a: 'Every booking executes inside a Serializable PostgreSQL transaction checking overlapping desk times, buffer windows, and same-user conflicts.',
    },
    {
      q: 'Are payments, SMS OTP, or camera QR scanning real right now?',
      a: 'No. In the current launch preview, payments and refunds are explicitly marked DEMO / simulated — no real card charges occur.',
    },
    {
      q: 'Which cities are supported in Phase 1?',
      a: 'Mumbai, Navi Mumbai, and Pune.',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">How It Works</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
          <TextReveal text="Different ways to work. One connected experience." />
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-700 sm:text-base">
          Explore the exact step-by-step workflow for each of the five WORKVERSE personas, plus
          interactive previews of our booking safeguards.
        </p>
      </div>

      {/* Persona Tabs */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(PERSONAS) as PersonaKey[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setPersona(k)}
            className={`relative rounded-full border-2 border-ink px-4 py-2 text-xs font-extrabold transition-colors ${
              persona === k ? 'text-ink' : 'bg-white text-ink hover:bg-cream-100'
            }`}
          >
            {persona === k && (
              <motion.span
                layoutId="persona-pill"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 -z-0 rounded-full bg-sticky shadow-brutal-sm"
              />
            )}
            <span className="relative z-10">{PERSONAS[k].label}</span>
          </button>
        ))}
      </div>

      {/* Active Journey Steps */}
      <Card className="bg-cream-50 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-sticky shadow-brutal-sm">
              <current.icon className="h-5 w-5 text-ink" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink">{current.label}</h2>
              <p className="text-xs text-navy-700">{current.summary}</p>
            </div>
          </div>
          <Link to={current.cta}>
            <Button variant="navy" size="sm">{current.ctaLabel} →</Button>
          </Link>
        </div>

        <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {current.steps.map((s, idx) => (
            <motion.div
              key={`${persona}-${s.t}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.025 }}
              className="rounded-2xl border-2 border-ink bg-white p-4"
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-sticky text-[11px] font-extrabold text-ink">
                {idx + 1}
              </span>
              <h3 className="mt-2 font-display text-sm font-extrabold text-ink">{s.t}</h3>
              <p className="mt-1 text-xs leading-relaxed text-navy-700">{s.d}</p>
            </motion.div>
          ))}
        </div>
      </Card>

      {/* Interactive System Mechanism Demos */}
      <FadeUp>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-extrabold text-ink">
              Interactive Safety &amp; Operations Previews
            </h2>
            <Badge className="bg-sticky text-ink">Illustrative Preview</Badge>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {/* Conflict Prevention Demo */}
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-cobalt">
                <AlertTriangle className="h-4 w-4" /> Conflict Prevention
              </div>
              <p className="mt-2 text-xs leading-relaxed text-navy-700">
                Desk <strong>D-04</strong> is booked 10:00–14:00 IST with a 15-min buffer. Try
                requesting 13:30–16:00 IST.
              </p>
              <Button
                variant={demoConflictAttempt ? 'destructive' : 'outline'}
                size="sm"
                className="mt-4 w-full"
                onClick={() => setDemoConflictAttempt((v) => !v)}
              >
                {demoConflictAttempt ? 'Blocked: Overlap + Buffer' : 'Test Overlapping Slot'}
              </Button>
              {demoConflictAttempt && (
                <p className="mt-2 rounded-lg border border-red-300 bg-red-50 p-2 text-[11px] font-bold text-red-700">
                  409 Conflict (simulated): Next valid start time is 14:15 IST.
                </p>
              )}
            </Card>

            {/* QR Check-in Demo */}
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-cobalt">
                <QrCode className="h-4 w-4" /> QR Entry &amp; Exit
              </div>
              <p className="mt-2 text-xs leading-relaxed text-navy-700">
                Preview check-in verification state. Camera QR scanning is planned for mobile
                rollout; manual code check-in works today.
              </p>
              <div className="mt-4 flex items-center justify-between rounded-xl border-2 border-ink bg-cream-50 p-3 text-xs">
                <span className="font-extrabold text-ink">
                  {demoCheckedIn ? 'Status: CHECKED IN' : 'Status: CONFIRMED'}
                </span>
                <Button
                  variant={demoCheckedIn ? 'accent' : 'navy'}
                  size="sm"
                  onClick={() => setDemoCheckedIn((v) => !v)}
                >
                  {demoCheckedIn ? 'Log Exit' : 'Verify Entry'}
                </Button>
              </div>
            </Card>

            {/* Late Checkout Grace Calculator */}
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-cobalt">
                <Clock className="h-4 w-4" /> Late Checkout Rules
              </div>
              <p className="mt-2 text-xs text-navy-700">
                Illustrative 15-min grace period, then ₹75 per 30-min block.
              </p>
              <div className="mt-3">
                <label className="flex justify-between text-[11px] font-bold text-ink">
                  <span>Overstay minutes</span>
                  <span>{demoOverstayMins} mins</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={demoOverstayMins}
                  onChange={(e) => setDemoOverstayMins(Number(e.target.value))}
                  className="mt-1 w-full accent-cobalt"
                />
              </div>
              <p className="mt-2 rounded-lg border border-ink/20 bg-sticky/50 p-2 text-[11px] font-extrabold text-ink">
                {chargeableMins === 0
                  ? '₹0 fee — within grace period'
                  : `Est. extra charge: ₹${estLateFee} (${chargeableMins} mins past grace)`}
              </p>
            </Card>

            {/* Condition Photos */}
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-ink">
                <Camera className="h-4 w-4 text-cobalt" /> Condition Photos
              </div>
              <p className="mt-2 text-xs leading-relaxed text-navy-700">
                Before/after desk photo evidence protects both guests and providers during damage or
                cleanliness disputes. (Private S3 storage planned for production.)
              </p>
            </Card>

            {/* Refunds */}
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-ink">
                <RefreshCcw className="h-4 w-4 text-cobalt" /> Cancellation &amp; Refunds
              </div>
              <p className="mt-2 text-xs leading-relaxed text-navy-700">
                Cancellation cutoffs are displayed before booking confirmation. Prototype refunds
                are marked DEMO — no false live refund confirmations are shown.
              </p>
            </Card>

            {/* Provider Restrictions */}
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-ink">
                <ShieldCheck className="h-4 w-4 text-cobalt" /> Provider Restrictions
              </div>
              <p className="mt-2 text-xs leading-relaxed text-navy-700">
                Restricted zones, quiet-hour policies, and guest limits stay visible on the floor
                map and booking review step before you confirm.
              </p>
            </Card>
          </div>
        </div>
      </FadeUp>

      {/* FAQs */}
      <section id="faqs" className="scroll-mt-24">
        <Card className="p-6">
          <h2 className="font-display text-xl font-extrabold text-ink">Categorized FAQs</h2>
          <div className="mt-4 space-y-2.5">
            {faqs.map((f, idx) => (
              <div key={f.q} className="overflow-hidden rounded-xl border-2 border-ink bg-white">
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
        </Card>
      </section>
    </div>
  );
}

export function HelpCentrePage() {
  const [ticket, setTicket] = useState({ subject: '', category: 'Booking Issue', message: '' });
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div>
        <Badge>Help Centre &amp; Support</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">How can we help?</h1>
      </div>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <HelpCircle className="h-5 w-5 text-cobalt" /> Submit a Support Ticket
        </h2>
        {submitted ? (
          <div className="mt-4 rounded-xl border-2 border-ink bg-mint p-4 text-sm font-bold text-ink">
            Support ticket recorded locally in demo mode.
          </div>
        ) : (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <Input
              required
              placeholder="Subject"
              value={ticket.subject}
              onChange={(e) => setTicket({ ...ticket, subject: e.target.value })}
            />
            <Textarea
              required
              placeholder="Describe your issue or dispute..."
              value={ticket.message}
              onChange={(e) => setTicket({ ...ticket, message: e.target.value })}
            />
            <Button type="submit" variant="navy">Submit Ticket</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
