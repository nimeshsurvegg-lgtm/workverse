import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  QrCode,
  Sparkles,
  Users,
  Coffee,
  Wifi,
  Monitor,
  DoorOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { apiRequest } from '@/services/api';
import { formatCurrency } from '@/utils/format';
import { usePageMeta } from '@/utils/usePageMeta';

interface PublicOpportunity {
  id: string;
  title: string;
  companyName: string;
  location: string;
  experience: string;
  salaryRange: string;
  employmentType: string;
  postedAt: string;
  isDemo: boolean;
}

interface PublicWorkspace {
  id: string;
  name: string;
  city: string;
  address: string;
  category: string;
  minPricePerDay: number | null;
  currency: string;
  facilities: string[];
  totalDesks: number;
  availableDesks: number;
  reviewCount: number;
  avgRating: number | null;
  isDemo: boolean;
}

interface PublicEvent {
  id: string;
  title: string;
  organizer: string;
  date: string;
  location: string;
  city: string;
  category: string;
}

const DEMO_FLOOR_DESKS = [
  { id: 'D-01', floor: '3rd Floor', zone: 'Quiet Zone', status: 'AVAILABLE', price: 250 },
  { id: 'D-02', floor: '3rd Floor', zone: 'Quiet Zone', status: 'BOOKED', price: 250 },
  { id: 'D-03', floor: '3rd Floor', zone: 'Window Bay', status: 'AVAILABLE', price: 280 },
  { id: 'D-04', floor: '3rd Floor', zone: 'Window Bay', status: 'OCCUPIED', price: 280 },
  { id: 'D-05', floor: '3rd Floor', zone: 'Collab Pod', status: 'RESERVED', price: 320 },
  { id: 'D-06', floor: '3rd Floor', zone: 'Collab Pod', status: 'AVAILABLE', price: 320 },
];

const FALLBACK_OPPORTUNITIES: PublicOpportunity[] = [
  {
    id: 'opp-1',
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
    id: 'opp-2',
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
    id: 'opp-3',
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

const FALLBACK_WORKSPACES: PublicWorkspace[] = [
  {
    id: 'ws-1',
    name: 'Verve Workhouse',
    city: 'Mumbai',
    address: 'Andheri West, Mumbai',
    category: 'HOT_DESK',
    minPricePerDay: 250,
    currency: 'INR',
    facilities: ['Wi-Fi', 'Quiet Zone', 'Coffee'],
    totalDesks: 8,
    availableDesks: 5,
    reviewCount: 0,
    avgRating: null,
    isDemo: true,
  },
  {
    id: 'ws-2',
    name: 'Harbour Desk Co.',
    city: 'Navi Mumbai',
    address: 'Vashi Sector 17, Navi Mumbai',
    category: 'DEDICATED_DESK',
    minPricePerDay: 280,
    currency: 'INR',
    facilities: ['Wi-Fi', 'Monitors', 'Power'],
    totalDesks: 6,
    availableDesks: 4,
    reviewCount: 0,
    avgRating: null,
    isDemo: true,
  },
  {
    id: 'ws-3',
    name: 'Foundry Workspaces',
    city: 'Pune',
    address: 'Hinjawadi Phase 1, Pune',
    category: 'DEDICATED_DESK',
    minPricePerDay: 350,
    currency: 'INR',
    facilities: ['Wi-Fi', 'Meeting Room', 'Pantry'],
    totalDesks: 6,
    availableDesks: 3,
    reviewCount: 0,
    avgRating: null,
    isDemo: true,
  },
];

export function LandingPage() {
  usePageMeta({
    title: 'WORKVERSE | Your Work. Your Space. Your Next Opportunity.',
    description:
      'One interconnected professional ecosystem combining Reverse Recruitment and DeskShare across Mumbai, Navi Mumbai and Pune.',
    canonicalPath: '/',
  });

  const [opportunities, setOpportunities] = useState<PublicOpportunity[]>(FALLBACK_OPPORTUNITIES);
  const [workspaces, setWorkspaces] = useState<PublicWorkspace[]>(FALLBACK_WORKSPACES);
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [selectedDemoDesk, setSelectedDemoDesk] = useState(DEMO_FLOOR_DESKS[0]);

  useEffect(() => {
    apiRequest<{
      featuredOpportunities: PublicOpportunity[];
      featuredWorkspaces: PublicWorkspace[];
      featuredEvents: PublicEvent[];
    }>('/v1/public/homepage')
      .then((res) => {
        if (res.featuredOpportunities?.length) setOpportunities(res.featuredOpportunities);
        if (res.featuredWorkspaces?.length) setWorkspaces(res.featuredWorkspaces);
        if (res.featuredEvents?.length) setEvents(res.featuredEvents);
      })
      .catch(() => {});
  }, []);

  const deskColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return 'bg-cobalt text-white border-ink';
      case 'BOOKED':
        return 'bg-sticky text-ink border-ink';
      case 'OCCUPIED':
        return 'bg-ink text-white border-ink';
      default:
        return 'bg-slate-200 text-slate-700 border-ink';
    }
  };

  return (
    <div className="space-y-20 pb-16">
      {/* SECTION 1 — SPLIT EDITORIAL HERO */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-sticky px-3.5 py-1 text-xs font-extrabold text-ink shadow-brutal-sm">
              <Sparkles className="h-3.5 w-3.5" />
              MUMBAI · NAVI MUMBAI · PUNE
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[54px]">
              YOUR WORK.
              <br />
              YOUR SPACE.
              <br />
              <span className="inline-block mt-1 rounded-xl border-2 border-ink bg-sticky px-3 py-0.5 shadow-brutal-sm">
                YOUR NEXT OPPORTUNITY.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-navy-700 sm:text-lg">
              One professional ecosystem to discover career opportunities, connect with employers
              and find the right place to work.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link to="/register">
                <Button variant="sticky" size="lg">
                  Explore WORKVERSE <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button variant="outline" size="lg">
                  See How It Works
                </Button>
              </Link>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Discover talent. Find opportunities. Book your workspace. All in one place.
            </p>
          </div>

          {/* Hero Visual: Connected Interview Ticket + Desk Pass (Reference A) */}
          <div className="relative space-y-5 lg:col-span-6">
            {/* Sticky Yellow Interview Offer Card */}
            <div className="relative rounded-2xl border-2 border-ink bg-sticky p-5 shadow-brutal">
              <div className="mx-auto -mt-8 mb-3 h-4 w-24 rounded-sm border-2 border-ink bg-cream-50" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink/70">
                    Illustrative Interview Invitation
                  </span>
                  <h2 className="mt-1 font-display text-lg font-extrabold text-ink">
                    Banyan Technologies wants to interview you
                  </h2>
                  <p className="text-sm font-bold text-ink">Frontend Developer · ₹5–8 LPA</p>
                </div>
                <span className="rounded-full border-2 border-ink bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                  ONSITE
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-ink">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> Andheri West, Mumbai
                </span>
                <span className="underline">Recommended desks nearby →</span>
              </div>
            </div>

            {/* Visual Connector Pill */}
            <div className="flex justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-cobalt px-4 py-1 text-xs font-extrabold text-white shadow-brutal-sm">
                <ArrowRight className="h-3.5 w-3.5 rotate-90" />
                One account connects interview → workspace
              </div>
            </div>

            {/* Ticket-Style Desk Pass Card */}
            <div className="rounded-2xl border-2 border-ink bg-white p-5 shadow-brutal">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    DeskShare Booking Pass (Preview)
                  </p>
                  <p className="mt-0.5 font-display text-xl font-extrabold text-ink">
                    Kintsugi Design Lab
                  </p>
                  <p className="text-xs text-slate-600">Andheri West · 3rd Floor, West Wing</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-mint px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                  <CheckCircle2 className="h-3 w-3" /> CONFIRMED
                </span>
              </div>
              <div className="my-4 border-t-2 border-dashed border-ink/30" />
              <div className="flex items-center justify-between">
                <div className="flex gap-6">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">Seat</p>
                    <p className="font-display text-base font-extrabold text-ink">Desk D-04</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase text-slate-400">Pass</p>
                    <p className="font-display text-base font-extrabold text-ink">10:00 – 18:00</p>
                  </div>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-cream-50">
                  <QrCode className="h-7 w-7 text-ink" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — TWO CAPABILITIES, ONE ECOSYSTEM */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <Badge>Two Capabilities · One Ecosystem</Badge>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            MORE THAN A JOB PLATFORM. MORE THAN A WORKSPACE MARKETPLACE.
          </h2>
          <p className="mt-3 text-base text-navy-700">
            WORKVERSE brings professional opportunities and flexible workspaces together, helping
            individuals and businesses move forward without switching between disconnected
            platforms.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card className="bg-sticky p-7 flex flex-col justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-white shadow-brutal-sm">
                <Briefcase className="h-5 w-5 text-ink" />
              </div>
              <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-ink/70">
                Reverse Recruitment
              </p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-ink">
                Let Opportunities Find You.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink">
                Build your professional profile, showcase your skills and let employers discover
                your potential. Explore interview invitations, manage your career preferences and
                connect with companies looking for talent.
              </p>
              <ul className="mt-4 space-y-2 text-sm font-semibold text-ink">
                {[
                  'Employer-led candidate discovery',
                  'Professional profiles and portfolios',
                  'Interview invitations',
                  'Shortlists and career activity',
                  'Personalised opportunity discovery',
                ].map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" /> {b}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <Link to="/talent">
                <Button variant="outline">
                  Explore Recruitment <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>

          <Card className="bg-cobalt p-7 text-white flex flex-col justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-white text-ink shadow-brutal-sm">
                <Building2 className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-blue-200">
                DeskShare
              </p>
              <h3 className="mt-1 font-display text-2xl font-extrabold">
                Find Your Space. Get More Done.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-blue-100">
                Discover desks, offices and meeting rooms that fit your schedule and budget.
                Compare workspaces, explore availability and reserve the space you need.
              </p>
              <ul className="mt-4 space-y-2 text-sm font-semibold text-white">
                {[
                  'Location-based discovery',
                  'Individual desk selection',
                  'Real-time availability checks',
                  'Workspace booking',
                  'Booking passes and QR/code check-in',
                ].map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sticky" /> {b}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <Link to="/workspaces">
                <Button variant="sticky">
                  Explore DeskShare <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* SECTION 3 — THE CONNECTION */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border-2 border-ink bg-white p-8 shadow-brutal">
          <Badge variant="cobalt">The Differentiator</Badge>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-ink sm:text-4xl">
            YOUR NEXT OPPORTUNITY COULD BE A DESK AWAY.
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-navy-700 sm:text-base">
            An interview is more than a calendar invitation. It can mean finding a nearby place to
            prepare, connect or work. WORKVERSE brings these experiences together.
          </p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-cobalt">
                Journey 01 · Candidate Flow
              </p>
              <ol className="mt-3 space-y-2.5 text-sm font-semibold text-ink">
                {[
                  'An employer discovers a candidate',
                  'The candidate receives an interview invitation',
                  'WORKVERSE recommends nearby workspaces',
                  'The candidate selects a desk',
                  'The candidate receives a booking pass',
                ].map((step, i) => (
                  <li key={step} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sticky text-xs font-extrabold">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                Journey 02 · Company Flow
              </p>
              <ol className="mt-3 space-y-2.5 text-sm font-semibold text-ink">
                {[
                  'A company discovers talent',
                  'The company lists unused office desks',
                  'Professionals discover and book those desks',
                  'The company manages hiring and workspace activity together',
                ].map((step, i) => (
                  <li key={step} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-mint text-xs font-extrabold">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — HOW WORKVERSE WORKS (4 AUDIENCES) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
          ONE PLATFORM. MULTIPLE WAYS TO MOVE FORWARD.
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'For Candidates',
              desc: 'Create your profile, get discovered by employers, manage interview invitations and discover workspaces that fit your professional journey.',
              cta: 'Build Your Profile',
              to: '/register?role=CANDIDATE',
              tone: 'bg-sticky',
            },
            {
              title: 'For Employers',
              desc: 'Discover talent, manage recruitment, send interview invitations and monetise unused office space.',
              cta: 'Find Talent',
              to: '/talent',
              tone: 'bg-white',
            },
            {
              title: 'For Professionals',
              desc: 'Explore flexible desks, compare workspaces, book your preferred spot and access professional events.',
              cta: 'Find a Workspace',
              to: '/workspaces',
              tone: 'bg-white',
            },
            {
              title: 'For Workspace Providers',
              desc: 'List unused desks, manage availability, receive bookings and connect with a wider professional audience.',
              cta: 'List Your Workspace',
              to: '/register?role=PROVIDER',
              tone: 'bg-cobalt text-white',
            },
          ].map((item) => (
            <Card key={item.title} className={`p-6 flex flex-col justify-between ${item.tone}`}>
              <div>
                <h3 className="font-display text-lg font-extrabold">{item.title}</h3>
                <p className={`mt-2 text-sm leading-relaxed ${item.tone.includes('text-white') ? 'text-blue-100' : 'text-navy-700'}`}>
                  {item.desc}
                </p>
              </div>
              <Link to={item.to} className="mt-5 inline-block">
                <Button size="sm" variant={item.tone.includes('text-white') ? 'sticky' : 'outline'}>
                  {item.cta} →
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* SECTION 5 — FEATURED OPPORTUNITIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge>Illustrative Demo Data</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              OPPORTUNITIES WORTH EXPLORING.
            </h2>
          </div>
          <Link to="/register?role=CANDIDATE">
            <Button variant="outline" size="sm">View All Opportunities →</Button>
          </Link>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {opportunities.slice(0, 3).map((opp) => (
            <Card key={opp.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-ink bg-sticky px-2.5 py-0.5 text-[10px] font-extrabold text-ink">
                    {opp.employmentType}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">{opp.postedAt}</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-extrabold text-ink">{opp.title}</h3>
                <p className="text-sm font-semibold text-cobalt">{opp.companyName}</p>
                <div className="mt-3 space-y-1 text-xs text-navy-700">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {opp.location} · {opp.experience}
                  </p>
                  <p className="font-bold text-ink">{opp.salaryRange}</p>
                </div>
              </div>
              <p className="mt-4 border-t border-dashed border-ink/20 pt-3 text-[11px] text-slate-500">
                Fictional illustrative listing — sign up to build your profile.
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* SECTION 6 — FEATURED WORKSPACES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="cobalt">Mumbai · Navi Mumbai · Pune</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              FIND YOUR NEXT PLACE TO WORK.
            </h2>
          </div>
          <Link to="/workspaces">
            <Button variant="outline" size="sm">Explore All Workspaces →</Button>
          </Link>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {workspaces.slice(0, 3).map((ws) => (
            <Card key={ws.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      {ws.category.replace(/_/g, ' ')}
                    </p>
                    <h3 className="font-display text-lg font-extrabold text-ink">{ws.name}</h3>
                    <p className="text-xs text-slate-600">{ws.address}</p>
                  </div>
                  <span className="shrink-0 rounded-lg border-2 border-ink bg-sticky px-2 py-0.5 text-xs font-extrabold text-ink">
                    {ws.minPricePerDay ? `${formatCurrency(ws.minPricePerDay, ws.currency)}/day` : '₹/day'}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ws.facilities.slice(0, 3).map((f) => (
                    <span
                      key={f}
                      className="rounded-full border border-ink/30 bg-cream-50 px-2.5 py-0.5 text-[11px] font-semibold text-ink"
                    >
                      {f}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-bold text-ink">
                  <span>{ws.availableDesks} of {ws.totalDesks} desks open</span>
                  {ws.avgRating !== null && (
                    <span className="text-emerald-700">★ {ws.avgRating} ({ws.reviewCount})</span>
                  )}
                </div>
              </div>
              <Link
                to={ws.id.startsWith('ws-') ? '/workspaces' : `/workspaces/${ws.id}`}
                className="mt-4 inline-block"
              >
                <Button size="sm" variant="navy" className="w-full">
                  View Workspace &amp; Floor Map →
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* SECTION 7 — INTERACTIVE ILLUSTRATIVE FLOOR MAP PREVIEW (Reference B) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-3xl border-2 border-ink bg-white p-7 shadow-brutal lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Badge variant="outline">Illustrative Demo Floor Map</Badge>
            <h2 className="font-display text-3xl font-extrabold text-ink">
              KNOW YOUR DESK BEFORE YOU ARRIVE.
            </h2>
            <p className="text-sm leading-relaxed text-navy-700">
              Choose your desk, understand the office layout and receive your booking pass before
              stepping into the workspace. This preview is an illustrative layout — live inventory
              is shown inside each DeskShare listing.
            </p>
            <div className="rounded-2xl border-2 border-ink bg-cream-50 p-4 text-sm">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Selected Demo Desk
              </p>
              <p className="mt-1 font-display text-xl font-extrabold text-ink">
                {selectedDemoDesk.id} · {selectedDemoDesk.zone}
              </p>
              <p className="text-xs text-slate-600">
                {selectedDemoDesk.floor} · Status: <strong>{selectedDemoDesk.status}</strong> · ₹{selectedDemoDesk.price}/day
              </p>
            </div>
            <Link to="/workspaces" className="inline-block">
              <Button variant="sticky">Explore DeskShare <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>

          <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-3 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1"><DoorOpen className="h-4 w-4" /> Entrance / Reception</span>
              <span className="rounded-full border border-ink bg-white px-2.5 py-0.5">Meeting Room</span>
              <span className="inline-flex items-center gap-1"><Coffee className="h-4 w-4" /> Pantry</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {DEMO_FLOOR_DESKS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedDemoDesk(d)}
                  className={`rounded-xl border-2 p-3 text-left transition-transform hover:-translate-y-0.5 ${deskColor(d.status)} ${
                    selectedDemoDesk.id === d.id ? 'ring-2 ring-ink ring-offset-2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold">{d.id}</span>
                    <Monitor className="h-3.5 w-3.5 opacity-80" />
                  </div>
                  <p className="mt-1 text-[10px] font-bold opacity-90">{d.status}</p>
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-bold text-ink">
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-ink bg-cobalt" /> Available</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-ink bg-sticky" /> Booked</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-ink bg-ink" /> Occupied</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-ink bg-slate-200" /> Reserved</span>
              <span className="ml-auto inline-flex items-center gap-1 text-slate-500"><Wifi className="h-3.5 w-3.5" /> Demo Layout</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8 — FOR BUSINESSES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="p-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-extrabold text-ink">
              YOUR PEOPLE. YOUR SPACE. ONE BUSINESS ECOSYSTEM.
            </h2>
            <p className="mt-2 text-sm text-navy-700">
              WORKVERSE helps businesses manage talent discovery and make better use of their
              workspace capacity.
            </p>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5">
              <h3 className="font-display text-lg font-extrabold text-ink">Recruitment</h3>
              <ul className="mt-3 space-y-1.5 text-sm text-navy-700">
                <li>• Discover talent</li>
                <li>• Manage candidates</li>
                <li>• Organise interviews</li>
                <li>• Track hiring activity</li>
              </ul>
            </div>
            <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5">
              <h3 className="font-display text-lg font-extrabold text-ink">Workspace</h3>
              <ul className="mt-3 space-y-1.5 text-sm text-navy-700">
                <li>• List unused desks</li>
                <li>• Manage office inventory</li>
                <li>• Receive bookings</li>
                <li>• Track utilisation</li>
              </ul>
            </div>
          </div>
          <Link to="/how-it-works" className="mt-6 inline-block">
            <Button variant="navy">Explore Business Features <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        </Card>
      </section>

      {/* SECTION 9 — EVENTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge>Community</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              CONNECT BEYOND THE WORKDAY.
            </h2>
            <p className="mt-1 text-sm text-navy-700">
              Discover hiring drives, professional meetups, workshops and networking opportunities.
            </p>
          </div>
          <Link to="/ecosystem">
            <Button variant="outline" size="sm">Explore Events →</Button>
          </Link>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {(events.length > 0
            ? events
            : [
                {
                  id: 'ev-1',
                  title: 'Mumbai Product & Frontend Meetup',
                  organizer: 'Banyan Technologies',
                  date: new Date(Date.now() + 7 * 86400000).toISOString(),
                  location: 'Andheri West, Mumbai',
                  city: 'Mumbai',
                  category: 'Networking',
                },
                {
                  id: 'ev-2',
                  title: 'Navi Mumbai Builder Cowork Day',
                  organizer: 'Harbour Desk Co.',
                  date: new Date(Date.now() + 10 * 86400000).toISOString(),
                  location: 'Vashi, Navi Mumbai',
                  city: 'Navi Mumbai',
                  category: 'Workshop',
                },
                {
                  id: 'ev-3',
                  title: 'Pune Design & Engineering Open House',
                  organizer: 'Kintsugi Design Lab',
                  date: new Date(Date.now() + 14 * 86400000).toISOString(),
                  location: 'Hinjawadi, Pune',
                  city: 'Pune',
                  category: 'Hiring Drive',
                },
              ]
          ).map((ev) => (
            <Card key={ev.id} className="p-5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="rounded-full border border-ink bg-mint px-2.5 py-0.5 text-ink">
                  {ev.category}
                </span>
                <span className="text-slate-500">Demo Event</span>
              </div>
              <h3 className="mt-3 font-display text-base font-extrabold text-ink">{ev.title}</h3>
              <p className="mt-1 text-xs font-semibold text-cobalt flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> {ev.organizer}
              </p>
              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(ev.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> {ev.location}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* SECTION 10 — FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border-2 border-ink bg-sticky p-10 text-center shadow-brutal">
          <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            READY TO FIND WHAT&apos;S NEXT?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-ink sm:text-base">
            Whether you&apos;re building your career, discovering talent or looking for a better
            place to work, your next step starts here.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register">
              <Button variant="navy" size="lg">
                Get Started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/workspaces">
              <Button variant="outline" size="lg">Explore Workspaces</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
