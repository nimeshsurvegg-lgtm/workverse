import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, CheckCircle2, HelpCircle, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div>
        <Badge>About WORKVERSE</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">
          Your Work. Your Space. Your Next Opportunity.
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-navy-700">
          WORKVERSE was built to fix two broken experiences at once: candidates spamming hundreds
          of job portals without replies, and companies paying for half-empty offices while remote
          workers struggle to find quiet, reliable desks.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-sticky p-6">
          <h2 className="font-display text-xl font-extrabold text-ink">Our Mission</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            Empower professionals with direct, transparent career invitations while turning unused
            corporate and coworking desks across India into accessible neighborhood workspaces.
          </p>
        </Card>
        <Card className="bg-cobalt p-6 text-white">
          <h2 className="font-display text-xl font-extrabold">Our Vision</h2>
          <p className="mt-2 text-sm leading-relaxed text-blue-100">
            One trusted account for your career and your daily workspace—with strict privacy
            boundaries separating your job search from your desk bookings.
          </p>
        </Card>
      </div>

      <Card className="p-8">
        <h2 className="font-display text-xl font-extrabold text-ink">Core Values</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3 text-sm">
          {[
            { title: 'Zero Candidate Spam', desc: 'Companies reach out with real roles and upfront ₹ LPA salary bands.' },
            { title: 'Privacy by Design', desc: 'Recruiters never see your DeskShare bookings; hosts never see your job search.' },
            { title: 'Honest Inventory', desc: 'Serializable database transactions prevent double bookings and stale slots.' },
          ].map((v) => (
            <div key={v.title} className="rounded-xl border-2 border-ink bg-white p-4">
              <p className="font-bold text-ink">{v.title}</p>
              <p className="mt-1 text-xs text-slate-600">{v.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/register"><Button variant="sticky">Create Free Account <ArrowRight className="h-4 w-4" /></Button></Link>
          <Link to="/contact"><Button variant="outline">Contact Team</Button></Link>
        </div>
      </Card>
    </div>
  );
}

export function HowItWorksPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const faqs = [
    { q: 'How does Reverse Recruitment work?', a: 'Create your profile once, set your salary expectations and visibility (Public, Companies Only, or Private), and verified companies invite you directly to interview.' },
    { q: 'How does DeskShare prevent double bookings?', a: 'Every reservation runs inside a Serializable PostgreSQL transaction that checks opening hours, blocked dates, and overlapping seat capacity.' },
    { q: 'Can one company account use both services?', a: 'Yes! A verified company account can shortlist and invite candidates while also listing surplus office desks and meeting rooms.' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div>
        <Badge variant="cobalt">How WORKVERSE Works</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">
          Two Marketplaces, Four Clear Journeys
        </h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {[
          { role: 'Candidate Journey', icon: Briefcase, steps: ['Complete profile & verify core skills', 'Set visibility & block any company', 'Accept, decline, or reschedule interview invites', 'Explore nearby DeskShare studios for interviews'], cta: '/talent', ctaLabel: 'Explore Talent' },
          { role: 'Recruiter & Company Journey', icon: Sparkles, steps: ['Verify company profile & team', 'Filter talent with rule-based match scores', 'Send invites & manage 8-stage Kanban pipeline', 'List unused office desks for extra revenue'], cta: '/register', ctaLabel: 'Register Company' },
          { role: 'Workspace User Journey', icon: Building2, steps: ['Search by city, date, category & ₹/day', 'Inspect map coordinates & verified reviews', 'Apply promo coupons or corporate credits', 'Check in at the desk with your QR pass'], cta: '/workspaces', ctaLabel: 'Find a Workspace' },
          { role: 'Workspace Provider Journey', icon: CheckCircle2, steps: ['List hot desks, cabins & meeting rooms', 'Configure opening hours & date slot overrides', 'Verify guest check-in codes (WV-CHK-...)', 'Track revenue & respond to verified reviews'], cta: '/register', ctaLabel: 'List Your Space' },
        ].map((j) => (
          <Card key={j.role} className="p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-sticky">
                <j.icon className="h-4 w-4 text-ink" />
              </div>
              <h2 className="font-display text-lg font-extrabold text-ink">{j.role}</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-navy-700">
              {j.steps.map((s, i) => (
                <li key={s} className="flex items-start gap-2">
                  <span className="font-extrabold text-cobalt">{i + 1}.</span> {s}
                </li>
              ))}
            </ul>
            <Link to={j.cta} className="mt-5 inline-block">
              <Button size="sm" variant="outline">{j.ctaLabel} →</Button>
            </Link>
          </Card>
        ))}
      </div>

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
  const [ticket, setTicket] = useState({ subject: '', category: 'Booking', message: '' });
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <Badge>Help Centre &amp; Support</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">How can we help?</h1>
      </div>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
          <HelpCircle className="h-5 w-5 text-cobalt" /> Submit a Support Note
        </h2>
        {submitted ? (
          <div className="mt-4 rounded-xl border-2 border-ink bg-mint p-4 text-sm font-bold text-ink">
            Demo note recorded locally.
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
