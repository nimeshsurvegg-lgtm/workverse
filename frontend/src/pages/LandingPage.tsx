import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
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

export function LandingPage() {
  const [workspaces, setWorkspaces] = useState<FeaturedWorkspace[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiRequest<{ workspaces: FeaturedWorkspace[] }>('/public/workspaces/featured')
      .then((res) => setWorkspaces(res.workspaces || []))
      .catch(() => {});
  }, []);

  const previewFaqs = [
    { q: 'Is candidate registration free?', a: 'Yes. Essential profile setup, visibility controls, opportunity discovery, and interview responses stay ₹0 forever.' },
    { q: 'Do I need separate accounts for Recruitment and DeskShare?', a: 'No. One WORKVERSE account covers both marketplaces while keeping recruitment privacy strictly separated from workspace bookings.' },
    { q: 'Are payments live right now?', a: 'No. In prototype/demo mode, DeskShare payments and refunds are simulated and clearly labelled DEMO — no live card charges occur.' },
    { q: 'Which cities are currently active?', a: 'Phase 1 is focused on Mumbai, Navi Mumbai, and Pune.' },
  ];

  return (
    <div className="space-y-20 pb-20">
      {/* HERO */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-sticky px-3.5 py-1 text-xs font-extrabold text-ink shadow-brutal-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Kaam bhi set. Desk bhi set. · Phase 1: Mumbai · Navi Mumbai · Pune
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-[54px]">
              Get Discovered for Work.{' '}
              <span className="inline-block rounded-xl border-2 border-ink bg-sticky px-2.5 py-0.5 shadow-brutal-sm">
                Book a Desk
              </span>{' '}
              When You Need One.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-navy-700 sm:text-lg">
              One platform uniting <strong>Reverse Recruitment</strong> and{' '}
              <strong>DeskShare</strong> across Mumbai, Navi Mumbai, and Pune. Build one verified
              profile for interview invites, or pick a specific desk on a real floor map.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/register">
                <Button variant="sticky" size="lg">
                  Create Free Account <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/how-it-works">
                <Button variant="outline" size="lg">See How It Works</Button>
              </Link>
            </div>
          </div>

          {/* Preview Ticket Composition */}
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-2xl border-2 border-ink bg-sticky p-5 shadow-brutal">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-ink/70">
                Reverse Recruitment · Illustrative Preview
              </p>
              <p className="mt-1 font-display text-lg font-extrabold text-ink">
                Verified team invites you to interview · ₹9–13 LPA
              </p>
              <p className="mt-1 text-xs font-bold text-ink">
                Accept, decline, or request another slot — no spam applies.
              </p>
            </div>
            <div className="rounded-2xl border-2 border-ink bg-white p-5 shadow-brutal">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    DeskShare Pass · Illustrative Preview
                  </p>
                  <p className="font-display text-xl font-extrabold text-ink">Desk D-04 · 3rd Floor</p>
                  <p className="text-xs text-slate-600">Mumbai · 10:00 – 18:00 IST</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-cream-50">
                  <QrCode className="h-6 w-6 text-ink" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DUAL MARKETPLACE ENTRY POINTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-extrabold text-ink">
          Two Marketplaces. Equal Priority.
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between bg-sticky p-7">
            <div>
              <Briefcase className="h-7 w-7 text-ink" />
              <h3 className="mt-3 font-display text-2xl font-extrabold text-ink">
                Discover Opportunities
              </h3>
              <p className="mt-2 text-sm text-ink">
                Build your profile once, set expected CTC (₹ LPA) and visibility controls
                (`Public`, `Companies Only`, or `Private`), and let verified companies invite you.
              </p>
            </div>
            <Link to="/register?intent=candidate" className="mt-5 inline-block">
              <Button variant="navy" size="sm">Build Your Profile →</Button>
            </Link>
          </Card>

          <Card className="flex flex-col justify-between bg-cobalt p-7 text-white">
            <div>
              <Building2 className="h-7 w-7 text-sticky" />
              <h3 className="mt-3 font-display text-2xl font-extrabold">Discover Workspaces</h3>
              <p className="mt-2 text-sm text-blue-100">
                Search hot desks, cabins, and meeting rooms by city, date, time, and real floor
                maps with server-validated availability and transparent INR pricing.
              </p>
            </div>
            <Link to="/workspaces" className="mt-5 inline-block">
              <Button variant="sticky" size="sm">Browse Workspaces →</Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* LIVE WORKSPACES PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="cobalt">Live DB Preview · Phase 1 Cities</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              Available Workspaces
            </h2>
          </div>
          <Link to="/workspaces">
            <Button variant="outline" size="sm">View All Workspaces →</Button>
          </Link>
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {workspaces.length === 0 ? (
            <Card className="p-6 text-sm text-slate-600 md:col-span-3">
              No published workspaces loaded yet.
            </Card>
          ) : (
            workspaces.map((ws) => (
              <Card key={ws.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-extrabold text-ink">{ws.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5" /> {ws.address}, {ws.city}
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
                </div>
                <Link to={`/workspaces/${ws.id}`} className="mt-4 block">
                  <Button variant="navy" size="sm" className="w-full">
                    Check Floor Map &amp; Book →
                  </Button>
                </Link>
              </Card>
            ))
          )}
        </div>
      </section>

      {/* TRUST & SAFETY */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-3xl font-extrabold text-ink">
          Clear Rules Before Every Action
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: 'No Double Bookings', desc: 'Serializable server-side overlap & buffer checks on every reservation.' },
            { icon: Lock, title: 'Strict Privacy Split', desc: 'Recruiters never see DeskShare bookings; hosts never see resumes or salaries.' },
            { icon: CheckCircle2, title: 'Company Verification', desc: 'COMPANIES_ONLY candidate profiles are restricted to verified members.' },
            { icon: QrCode, title: 'Access & Evidence', desc: 'Entry/exit check-in codes, grace period tracking & condition evidence.' },
          ].map((item) => (
            <Card key={item.title} className="p-5">
              <item.icon className="h-5 w-5 text-cobalt" />
              <h3 className="mt-3 font-display text-base font-extrabold text-ink">{item.title}</h3>
              <p className="mt-1 text-xs text-navy-700">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge>Proposed Launch Pricing (Excl. 18% GST)</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              Simple Launch Pricing (INR)
            </h2>
          </div>
          <Link to="/pricing">
            <Button variant="outline" size="sm">Compare All Plans →</Button>
          </Link>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {[
            { name: 'Candidate Core', price: '₹0', sub: 'Free forever · full privacy controls' },
            { name: 'Recruiter Starter', price: '₹1,999/mo', sub: '+ 18% GST · 3 roles · 30 invites/mo' },
            { name: 'Provider Commission', price: '10%', sub: '₹0 upfront · ₹0 customer booking fee' },
          ].map((p) => (
            <Card key={p.name} className="p-6">
              <p className="font-display text-lg font-extrabold text-ink">{p.name}</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-cobalt">{p.price}</p>
              <p className="mt-1 text-xs font-semibold text-slate-600">{p.sub}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ PREVIEW */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-extrabold text-ink">Straight Answers</h2>
        <div className="mt-4 space-y-2">
          {previewFaqs.map((f, idx) => (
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
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border-2 border-ink bg-sticky p-10 text-center shadow-brutal">
          <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
            Start With One Account
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-ink sm:text-base">
            Whether you&apos;re looking for your next interview, hiring your next engineer, or
            booking a quiet desk in Mumbai, Navi Mumbai, or Pune — start in one place.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register"><Button variant="navy" size="lg">Get Started</Button></Link>
            <Link to="/workspaces"><Button variant="outline" size="lg">Explore Workspaces</Button></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
