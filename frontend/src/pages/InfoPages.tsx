import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, CheckCircle2, HelpCircle, Layers, MapPin, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div>
        <Badge>About WORKVERSE</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink sm:text-5xl">
          One Ecosystem for Talent &amp; Workspace Infrastructure
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-navy-700">
          WORKVERSE eliminates the friction between talent acquisition and physical workspace
          infrastructure in India&apos;s fastest-growing business hubs.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          {
            title: 'Application Fatigue & Ghosting',
            desc: 'Solved via Reverse Recruitment where companies initiate high-intent, structured interview invitations.',
          },
          {
            title: 'Underutilized Commercial Real Estate',
            desc: 'Solved via DeskShare, allowing enterprises and operators to list spare desks safely.',
          },
          {
            title: 'Fragmented Professional Identity',
            desc: 'Solved via a single verified identity governing career profiles, workspace passes, and corporate benefits.',
          },
        ].map((p) => (
          <Card key={p.title} className="p-6">
            <h2 className="font-display text-lg font-extrabold text-ink">{p.title}</h2>
            <p className="mt-2 text-sm text-navy-700">{p.desc}</p>
          </Card>
        ))}
      </div>

      <Card className="p-8">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-cobalt" />
          <h2 className="font-display text-2xl font-extrabold text-ink">Platform Architecture</h2>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { label: 'Shared Identity Layer', desc: 'Single user account, RBAC & active context switching.' },
            { label: 'Privacy Engine', desc: 'Backend-enforced candidate visibility & company blocklists.' },
            { label: 'Transactional Booking Core', desc: 'Serializable PostgreSQL transactions & 10-min desk holds.' },
            { label: 'Unified Audit Ledger', desc: 'Immutable booking status history & access event logs.' },
          ].map((l) => (
            <div key={l.label} className="rounded-xl border-2 border-ink bg-cream-50 p-4">
              <p className="font-extrabold text-ink">{l.label}</p>
              <p className="mt-1 text-slate-600">{l.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-sticky p-6">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-ink/70">
            <MapPin className="h-4 w-4" /> Phase 1 — Active
          </div>
          <h3 className="mt-2 font-display text-2xl font-extrabold text-ink">
            Mumbai, Navi Mumbai, Pune
          </h3>
          <p className="mt-1 text-sm text-ink">
            BKC, Lower Parel, Andheri East, Powai, Vashi, Airoli, Belapur, Hinjawadi, Kharadi, Baner &amp; Koregaon Park.
          </p>
        </Card>
        <Card className="bg-cobalt p-6 text-white">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-blue-200">
            <ShieldCheck className="h-4 w-4" /> Phase 2 — Planned
          </div>
          <h3 className="mt-2 font-display text-2xl font-extrabold">
            Bengaluru, Hyderabad, Delhi NCR
          </h3>
          <p className="mt-1 text-sm text-blue-100">
            Planned expansion once Phase 1 density and verification SLA targets are complete.
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/how-it-works"><Button variant="sticky">Explore How It Works <ArrowRight className="h-4 w-4" /></Button></Link>
        <Link to="/pricing"><Button variant="outline">View Pricing</Button></Link>
      </div>
    </div>
  );
}

type PersonaKey = 'candidates' | 'recruiters' | 'customers' | 'providers' | 'companies';

const PERSONAS: Record<PersonaKey, { label: string; icon: typeof Briefcase; steps: { t: string; d: string }[]; cta: string }> = {
  candidates: {
    label: 'For Candidates',
    icon: Briefcase,
    cta: '/register?intent=candidate',
    steps: [
      { t: 'Create One Unified Profile', d: 'Add verified experience, skills, projects, and upload PDF resumes to private storage.' },
      { t: 'Control Your Visibility', d: 'Mask current employers, set expected CTC in INR, and toggle discovery status anytime.' },
      { t: 'Receive Direct Invitations', d: 'Review structured interview invites with role details, compensation bands, and proposed slots.' },
      { t: 'Prepare Anywhere', d: 'Book a quiet DeskShare pod nearby for your interview with a single tap.' },
    ],
  },
  recruiters: {
    label: 'For Recruiters',
    icon: Sparkles,
    cta: '/register?intent=company',
    steps: [
      { t: 'Precision Talent Search', d: 'Filter candidates by verified skills, notice period, location, and availability.' },
      { t: 'Collaborative Shortlisting', d: 'Organize talent pools, add internal evaluation notes, and compare profiles side-by-side.' },
      { t: 'Conflict-Free Scheduling', d: 'Send tracked interview invitations with automated calendar conflict checks.' },
    ],
  },
  customers: {
    label: 'For Workspace Customers',
    icon: Building2,
    cta: '/deskshare/search',
    steps: [
      { t: 'Search & Inspect Floor Maps', d: 'Filter by city, amenities, and budget; pick your exact desk on an interactive floor plan.' },
      { t: 'Instant Hold & Checkout', d: 'Lock your slot while completing checkout with transparent INR breakdowns.' },
      { t: 'Scan & Work', d: 'Present your time-bound QR/check-in pass at reception for instant verification.' },
    ],
  },
  providers: {
    label: 'For Workspace Providers',
    icon: Users,
    cta: '/register?intent=provider',
    steps: [
      { t: 'Verify & Map Inventory', d: 'Configure buildings/floors and plot interactive desk layouts mapped to real DB records.' },
      { t: 'Set Dynamic Rules', d: 'Define operating hours, hourly/daily pricing, buffer minutes, and cancellation policies.' },
      { t: 'Scan, Host & Settle', d: 'Verify guests on arrival/exit and monitor occupancy and late-exit fees.' },
    ],
  },
  companies: {
    label: 'For Companies (Hybrid)',
    icon: CheckCircle2,
    cta: '/register?intent=company',
    steps: [
      { t: 'Unified Business Account', d: 'Manage hiring teams and unused office desks under one verified corporate entity.' },
      { t: 'Employee Workspace Credits', d: 'Allocate monthly DeskShare allowances for distributed teams.' },
    ],
  },
};

export function HowItWorksPage() {
  const [persona, setPersona] = useState<PersonaKey>('candidates');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const current = PERSONAS[persona];

  const faqs = [
    { q: 'How does Reverse Recruitment enforce candidate privacy?', a: 'Visibility settings and company blocklists are enforced directly on the backend query layer. Recruiters can never view your private DeskShare bookings.' },
    { q: 'How does DeskShare prevent double bookings?', a: 'Every booking executes inside a Serializable PostgreSQL transaction checking overlapping desk times, buffer windows, and same-user cross-location conflicts.' },
    { q: 'Are payments real right now?', a: 'No. In prototype/demo mode, payments and refunds are explicitly marked as DEMO / simulated — no real card charges occur.' },
    { q: 'Which cities are supported in Phase 1?', a: 'Mumbai, Navi Mumbai, and Pune.' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div>
        <Badge variant="cobalt">How It Works</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">
          Five Personas. One Connected Ecosystem.
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(PERSONAS) as PersonaKey[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setPersona(k)}
            className={`rounded-full border-2 border-ink px-4 py-2 text-xs font-extrabold transition-all ${
              persona === k ? 'bg-sticky text-ink shadow-brutal-sm' : 'bg-white text-ink hover:bg-cream-100'
            }`}
          >
            {PERSONAS[k].label}
          </button>
        ))}
      </div>

      <Card className="p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-sticky">
              <current.icon className="h-5 w-5 text-ink" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-ink">{current.label}</h2>
          </div>
          <Link to={current.cta}>
            <Button variant="navy" size="sm">Get Started →</Button>
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {current.steps.map((s, idx) => (
            <div key={s.t} className="rounded-2xl border-2 border-ink bg-cream-50 p-4">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink bg-white text-xs font-extrabold text-cobalt">
                {idx + 1}
              </span>
              <h3 className="mt-2 font-display text-base font-extrabold text-ink">{s.t}</h3>
              <p className="mt-1 text-xs leading-relaxed text-navy-700">{s.d}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-xl font-extrabold text-ink">Categorized FAQs</h2>
        <div className="mt-4 space-y-2">
          {faqs.map((f, idx) => (
            <div key={f.q} className="rounded-xl border-2 border-ink bg-white">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between p-4 text-left text-sm font-bold text-ink"
              >
                {f.q}
                <span>{openFaq === idx ? '−' : '+'}</span>
              </button>
              {openFaq === idx && (
                <p className="border-t border-ink/15 px-4 py-3 text-sm text-navy-700">{f.a}</p>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function HelpCentrePage() {
  const [ticket, setTicket] = useState({ subject: '', category: 'Booking Issue', message: '' });
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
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
