import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeftRight,
  Briefcase,
  Building2,
  CheckCircle2,
  HelpCircle,
  MapPin,
  Sparkles,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { apiRequest } from '@/services/api';
import { usePageMeta } from '@/utils/usePageMeta';

export function AboutPage() {
  usePageMeta({
    title: 'About WORKVERSE | A Connected Professional Ecosystem',
    description:
      'Learn why WORKVERSE unites Reverse Recruitment and DeskShare into one connected ecosystem initially focused on Mumbai, Navi Mumbai and Pune.',
    canonicalPath: '/about',
  });

  const [activePair, setActivePair] = useState(0);
  const pairs = [
    { left: 'Candidate', right: 'Employer', note: 'Direct discovery, transparent salary bands and interview invitations.' },
    { left: 'Professional', right: 'Workspace Provider', note: 'Verified floor maps, clear pricing and reliable desk access.' },
    { left: 'Employer', right: 'DeskShare', note: 'Monetise unused office desks and meeting rooms from one portal.' },
    { left: 'Interview', right: 'Workspace Booking', note: 'Discover nearby desks to prepare before an onsite interview.' },
    { left: 'Company Event', right: 'Meeting Room', note: 'Host hiring drives and workshops inside bookable venues.' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
      {/* Hero */}
      <div className="grid items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Badge>About WORKVERSE</Badge>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight text-ink sm:text-5xl">
            WE&apos;RE REIMAGINING HOW PEOPLE WORK, CONNECT AND GROW.
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-navy-700">
            WORKVERSE brings professional opportunities and flexible workspaces into one connected
            ecosystem.
          </p>
        </div>
        <div className="rounded-3xl border-2 border-ink bg-sticky p-6 shadow-brutal lg:col-span-5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink/70">
            One Ecosystem · Two Marketplaces
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs font-extrabold text-ink">
            <div className="rounded-xl border-2 border-ink bg-white p-3">Reverse Recruitment</div>
            <div className="rounded-xl border-2 border-ink bg-cobalt p-3 text-white">DeskShare Spaces</div>
            <div className="rounded-xl border-2 border-ink bg-mint p-3">Interview Invites</div>
            <div className="rounded-xl border-2 border-ink bg-cream-50 p-3">Floor Maps &amp; Passes</div>
          </div>
        </div>
      </div>

      {/* The Problem */}
      <section>
        <Badge variant="outline">The Problem</Badge>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
          WORK IS CONNECTED. THE TOOLS WE USE AREN&apos;T.
        </h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            {
              title: 'Discovering Opportunities',
              desc: 'Professionals often depend on disconnected job portals and application processes. Discovering the right opportunity can be difficult.',
            },
            {
              title: 'Finding Workspaces',
              desc: 'People and teams may need flexible places to work, but finding suitable desks and understanding availability can take time.',
            },
            {
              title: 'Underused Office Capacity',
              desc: 'Businesses can have desks and meeting rooms that remain unused while professionals nearby are searching for suitable workspaces.',
            },
          ].map((p, i) => (
            <Card key={p.title} className="p-6">
              <span className="font-display text-sm font-extrabold text-cobalt">0{i + 1}</span>
              <h3 className="mt-2 font-display text-lg font-extrabold text-ink">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-700">{p.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Our Solution — Interactive Ecosystem Diagram */}
      <Card className="p-8">
        <Badge variant="cobalt">Our Solution</Badge>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
          ONE ECOSYSTEM. TWO CONNECTED EXPERIENCES.
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-navy-700">
          WORKVERSE connects reverse recruitment with workspace discovery. Employers can find talent
          and list unused workspace. Professionals can manage career opportunities and discover
          places to work through one account.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {pairs.map((pair, idx) => (
            <button
              key={pair.left}
              type="button"
              onClick={() => setActivePair(idx)}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                activePair === idx ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink hover:bg-cream-100'
              }`}
            >
              {pair.left} <ArrowLeftRight className="h-3 w-3" /> {pair.right}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-2xl border-2 border-ink bg-cream-50 p-5 text-sm">
          <p className="font-display text-lg font-extrabold text-ink">
            {pairs[activePair].left} ↔ {pairs[activePair].right}
          </p>
          <p className="mt-1 text-navy-700">{pairs[activePair].note}</p>
        </div>
      </Card>

      {/* Mission & Vision */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-sticky p-7">
          <h2 className="font-display text-xl font-extrabold text-ink">OUR MISSION</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            To make professional opportunities and workspace access more connected, accessible and
            useful for individuals and businesses.
          </p>
        </Card>
        <Card className="bg-cobalt p-7 text-white">
          <h2 className="font-display text-xl font-extrabold">OUR VISION</h2>
          <p className="mt-2 text-sm leading-relaxed text-blue-100">
            To build a professional ecosystem where finding opportunities, connecting with people
            and accessing the right workspace feel like parts of one seamless experience.
          </p>
        </Card>
      </div>

      {/* Who We Serve */}
      <section>
        <h2 className="font-display text-2xl font-extrabold text-ink">Who We Serve</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Candidates', desc: 'People looking to showcase their skills and connect with employers.' },
            { title: 'Employers', desc: 'Businesses looking to discover talent and manage hiring activity.' },
            { title: 'Professionals', desc: 'Individuals looking for flexible workspaces and professional connections.' },
            { title: 'Workspace Providers', desc: 'Businesses looking to manage and monetise available workspace capacity.' },
          ].map((a) => (
            <Card key={a.title} className="p-5">
              <h3 className="font-display text-base font-extrabold text-ink">{a.title}</h3>
              <p className="mt-1.5 text-xs text-navy-700">{a.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Product Principles */}
      <section>
        <h2 className="font-display text-2xl font-extrabold text-ink">Product Principles</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { t: 'Connected by Design', d: 'Both services share one coherent ecosystem.' },
            { t: 'User Control', d: 'Users manage their profiles, preferences and privacy.' },
            { t: 'Transparency', d: 'Booking details, prices and policies are clearly communicated.' },
            { t: 'Trust', d: 'Permissions, verification and responsible operations matter.' },
            { t: 'Practicality', d: 'Features should solve real workflow problems.' },
            { t: 'Accessibility', d: 'Design should work across devices and user needs.' },
          ].map((p) => (
            <div key={p.t} className="rounded-2xl border-2 border-ink bg-white p-5">
              <p className="font-display text-sm font-extrabold text-ink">{p.t}</p>
              <p className="mt-1 text-xs text-slate-600">{p.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Initial Focus */}
      <Card className="bg-cream-50 p-7">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cobalt">
          <MapPin className="h-4 w-4" /> Initial Regional Focus
        </div>
        <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">
          STARTING LOCAL. BUILT TO CONNECT.
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-navy-700">
          WORKVERSE is initially focused on <strong>Mumbai</strong>, <strong>Navi Mumbai</strong>{' '}
          and <strong>Pune</strong>. Our first goal is to build a reliable experience for
          professionals, businesses and workspace providers in these regions.
        </p>
      </Card>

      {/* Final CTA */}
      <div className="rounded-3xl border-2 border-ink bg-sticky p-9 text-center shadow-brutal">
        <h2 className="font-display text-3xl font-extrabold text-ink">
          BE PART OF A MORE CONNECTED WORK EXPERIENCE.
        </h2>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/register">
            <Button variant="navy" size="lg">Join WORKVERSE <ArrowRight className="h-4 w-4" /></Button>
          </Link>
          <Link to="/how-it-works">
            <Button variant="outline" size="lg">Explore How It Works</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

type JourneyKey = 'candidate' | 'employer' | 'customer' | 'provider';

const JOURNEYS: Record<
  JourneyKey,
  {
    label: string;
    heading: string;
    icon: typeof Briefcase;
    steps: { title: string; desc: string }[];
    cta: { label: string; to: string };
  }
> = {
  candidate: {
    label: 'Candidate',
    heading: 'YOUR SKILLS. YOUR OPPORTUNITIES. YOUR SPACE.',
    icon: Briefcase,
    steps: [
      { title: 'Create Your Profile', desc: 'Add your education, experience, skills, projects and career preferences.' },
      { title: 'Get Discovered', desc: 'Employers can discover your professional profile based on their hiring requirements and your visibility settings.' },
      { title: 'Receive Invitations', desc: 'Review interview invitations and manage your responses.' },
      { title: 'Discover a Workspace', desc: 'For an in-person interview or focused work session, explore available desks near your preferred location.' },
      { title: 'Book Your Desk', desc: 'Choose your date, time and desk, review the office rules and complete the booking.' },
      { title: 'Access Your Workspace', desc: 'Use your booking pass to verify entry and follow the provider’s check-in and checkout procedures.' },
    ],
    cta: { label: 'Build Your Profile', to: '/register?role=CANDIDATE' },
  },
  employer: {
    label: 'Employer',
    heading: 'DISCOVER TALENT. BUILD YOUR TEAM.',
    icon: Sparkles,
    steps: [
      { title: 'Create a Company Account', desc: 'Register your business and complete the appropriate company information.' },
      { title: 'Discover Candidates', desc: 'Search professional profiles using relevant skills, experience, location and preferences.' },
      { title: 'Shortlist Talent', desc: 'Save candidates, compare profiles and organise recruitment activity.' },
      { title: 'Invite Candidates', desc: 'Send interview invitations with role, date, time, location and instructions.' },
      { title: 'Manage Hiring', desc: 'Track responses, interviews and candidate progress through the recruitment pipeline.' },
      { title: 'Manage Workspace', desc: 'List unused desks or meeting rooms and manage workspace bookings through the same company portal.' },
    ],
    cta: { label: 'Discover Talent', to: '/talent' },
  },
  customer: {
    label: 'Workspace Customer',
    heading: 'FIND A SPACE THAT WORKS FOR YOU.',
    icon: Building2,
    steps: [
      { title: 'Search', desc: 'Select your city, locality, date, time and workspace requirements.' },
      { title: 'Compare', desc: 'Review prices, facilities, office details and available desks.' },
      { title: 'Select Your Desk', desc: 'Explore the office layout and select an available desk where individual desk selection is supported.' },
      { title: 'Review and Book', desc: 'Check the booking details, office rules, cancellation policy and payment breakdown.' },
      { title: 'Receive Your Pass', desc: 'View the confirmed booking, floor information, desk number and access instructions.' },
      { title: 'Check In and Check Out', desc: 'Follow the provider’s access verification process and complete checkout according to the booking rules.' },
    ],
    cta: { label: 'Find a Workspace', to: '/workspaces' },
  },
  provider: {
    label: 'Workspace Provider',
    heading: 'TURN AVAILABLE SPACE INTO OPPORTUNITY.',
    icon: Users,
    steps: [
      { title: 'Register', desc: 'Create a provider account and submit the required business information.' },
      { title: 'Add Workspace', desc: 'Enter the location, facilities, images, operating hours and pricing.' },
      { title: 'Configure Inventory', desc: 'Create floors, office maps, desk numbers, categories and availability.' },
      { title: 'Publish', desc: 'Make approved workspace listings discoverable.' },
      { title: 'Manage Bookings', desc: 'Review customers, bookings, occupancy and access verification.' },
      { title: 'Track Performance', desc: 'Monitor utilisation, revenue, reviews and workspace performance.' },
    ],
    cta: { label: 'List Your Workspace', to: '/register?role=PROVIDER' },
  },
};

export function HowItWorksPage() {
  usePageMeta({
    title: 'How WORKVERSE Works | Recruitment & DeskShare',
    description:
      'Step-by-step journeys for candidates, employers, workspace customers and providers inside the WORKVERSE ecosystem.',
    canonicalPath: '/how-it-works',
  });

  const [activeJourney, setActiveJourney] = useState<JourneyKey>('candidate');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [faqs, setFaqs] = useState<{ q: string; a: string }[]>([
    { q: 'What is WORKVERSE?', a: 'WORKVERSE is one connected professional ecosystem bringing Reverse Recruitment and DeskShare together under a single account, initially focused on Mumbai, Navi Mumbai and Pune.' },
    { q: 'Do I need separate accounts for Recruitment and DeskShare?', a: 'No. One account gives you access to both capabilities according to your role and permissions.' },
    { q: 'Where is WORKVERSE currently available?', a: 'WORKVERSE is initially focused on Mumbai, Navi Mumbai and Pune.' },
  ]);

  useEffect(() => {
    apiRequest<{ faqs: { q: string; a: string }[] }>('/v1/public/how-it-works')
      .then((res) => {
        if (res.faqs?.length) setFaqs(res.faqs);
      })
      .catch(() => {});
  }, []);

  const current = JOURNEYS[activeJourney];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      {/* Hero */}
      <div className="max-w-3xl">
        <Badge variant="cobalt">How It Works</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink sm:text-5xl">
          EVERYTHING CONNECTS. YOUR NEXT STEP STARTS HERE.
        </h1>
        <p className="mt-3 text-base text-navy-700">
          From discovering professional opportunities to booking a desk, WORKVERSE brings your work
          journey together.
        </p>
      </div>

      {/* Interactive Journey Tabs */}
      <div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="User journeys">
          {(Object.keys(JOURNEYS) as JourneyKey[]).map((key) => (
            <button
              key={key}
              role="tab"
              type="button"
              aria-selected={activeJourney === key}
              onClick={() => setActiveJourney(key)}
              className={`rounded-full border-2 border-ink px-4 py-2 text-sm font-extrabold transition-all ${
                activeJourney === key
                  ? 'bg-sticky text-ink shadow-brutal-sm'
                  : 'bg-white text-ink hover:bg-cream-100'
              }`}
            >
              {JOURNEYS[key].label}
            </button>
          ))}
        </div>

        <Card className="mt-5 p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-sticky">
                <current.icon className="h-5 w-5 text-ink" />
              </div>
              <h2 className="font-display text-2xl font-extrabold text-ink">{current.heading}</h2>
            </div>
            <Link to={current.cta.to}>
              <Button variant="navy" size="sm">
                {current.cta.label} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {current.steps.map((s, idx) => (
              <div key={s.title} className="rounded-2xl border-2 border-ink bg-cream-50 p-4">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-white text-xs font-extrabold text-cobalt">
                  {idx + 1}
                </span>
                <h3 className="mt-2 font-display text-base font-extrabold text-ink">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-navy-700">{s.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Connected Experience Examples */}
      <section>
        <Badge>Where Recruitment Meets DeskShare</Badge>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
          THE CONNECTED EXPERIENCE
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {[
            { t: 'Interview to Workspace', d: 'A candidate receives an in-person interview invitation. WORKVERSE helps discover available workspaces near the interview location.' },
            { t: 'Employer to Workspace Provider', d: 'A company lists its unused desks and meeting rooms. Professionals can discover and book the available spaces.' },
            { t: 'Hiring Event to Meeting Room', d: 'A company creates a hiring event and links it to a suitable bookable venue.' },
            { t: 'Employee Workspace Benefits', d: 'A company offers workspace credits to employees who access eligible workspaces through WORKVERSE.' },
          ].map((ex) => (
            <Card key={ex.t} className="p-6">
              <p className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
                <CheckCircle2 className="h-4 w-4 text-cobalt" /> {ex.t}
              </p>
              <p className="mt-1.5 text-sm text-navy-700">{ex.d}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Regional Availability */}
      <Card className="bg-cobalt p-7 text-white">
        <h2 className="font-display text-2xl font-extrabold">OUR INITIAL SERVICE AREAS</h2>
        <p className="mt-1 text-sm text-blue-100">
          These are our initial supported regions. Other cities are not currently advertised as
          active service areas.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {['Mumbai', 'Navi Mumbai', 'Pune'].map((city) => (
            <span
              key={city}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-sticky px-4 py-1.5 text-sm font-extrabold text-ink"
            >
              <MapPin className="h-4 w-4" /> {city}
            </span>
          ))}
        </div>
      </Card>

      {/* FAQ Accordion */}
      <Card className="p-6">
        <h2 className="font-display text-xl font-extrabold text-ink">Frequently Asked Questions</h2>
        <div className="mt-4 space-y-2">
          {faqs.map((f, idx) => (
            <div key={f.q} className="rounded-xl border-2 border-ink bg-white">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between p-4 text-left text-sm font-bold text-ink"
              >
                {f.q}
                <span className="ml-4 text-lg">{openFaq === idx ? '−' : '+'}</span>
              </button>
              {openFaq === idx && (
                <p className="border-t border-ink/15 px-4 py-3 text-sm text-navy-700">{f.a}</p>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Final CTA */}
      <div className="rounded-3xl border-2 border-ink bg-sticky p-9 text-center shadow-brutal">
        <h2 className="font-display text-3xl font-extrabold text-ink">
          NOW THAT YOU KNOW HOW IT WORKS, TAKE YOUR NEXT STEP.
        </h2>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/register">
            <Button variant="navy" size="lg">Create an Account</Button>
          </Link>
          <Link to="/workspaces">
            <Button variant="outline" size="lg">Explore Workspaces</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function HelpCentrePage() {
  const [ticket, setTicket] = useState({ subject: '', category: 'Booking', message: '' });
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <Badge>Help Centre &amp; Support</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">How can we help?</h1>
        <p className="mt-2 text-sm text-navy-700">
          Submit a support enquiry via our <Link to="/contact" className="font-bold text-cobalt underline">Contact &amp; Enquiries page</Link> or review the quick guides below.
        </p>
      </div>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <HelpCircle className="h-5 w-5 text-cobalt" /> Submit a Quick Support Note
        </h2>
        {submitted ? (
          <div className="mt-4 rounded-xl border-2 border-ink bg-mint p-4 text-sm font-bold text-ink">
            Demo note recorded locally. For database-backed enquiries, use the Contact page.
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
              placeholder="Describe your issue..."
              value={ticket.message}
              onChange={(e) => setTicket({ ...ticket, message: e.target.value })}
            />
            <Button type="submit" variant="navy">Submit Note</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
