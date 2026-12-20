import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/services/api';
import { usePageMeta } from '@/utils/usePageMeta';

interface PricingFeature {
  id: string;
  featureName: string;
  availabilityStatus: string;
}

interface PricingPlan {
  id: string;
  audienceType: 'CANDIDATE' | 'EMPLOYER' | 'PROVIDER';
  name: string;
  description: string;
  price: number | null;
  billingPeriod: string;
  currency: string;
  isAvailable: boolean;
  badgeLabel?: string | null;
  features: PricingFeature[];
}

interface PricingResponse {
  candidatePlans: PricingPlan[];
  employerPlans: PricingPlan[];
  providerPlans: PricingPlan[];
  bookingExample: {
    label: string;
    basePrice: number;
    durationLabel: string;
    additionalFees: number;
    taxes: number;
    total: number;
    currency: string;
    note: string;
  };
  faqs: { q: string; a: string }[];
  disclaimer: string;
}

type TabKey = 'CANDIDATE' | 'EMPLOYER' | 'PROVIDER' | 'BOOKINGS';

export function PricingPage() {
  usePageMeta({
    title: 'WORKVERSE Pricing | Candidates, Employers & Workspace Providers',
    description:
      'Explore configurable plans for candidates, employers and workspace providers, plus how DeskShare booking prices work in INR.',
    canonicalPath: '/pricing',
  });

  const [tab, setTab] = useState<TabKey>('CANDIDATE');
  const [data, setData] = useState<PricingResponse | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<PricingResponse>('/v1/public/pricing')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const currentPlans =
    tab === 'CANDIDATE'
      ? data?.candidatePlans || []
      : tab === 'EMPLOYER'
        ? data?.employerPlans || []
        : tab === 'PROVIDER'
          ? data?.providerPlans || []
          : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      {/* Hero */}
      <div className="max-w-3xl">
        <Badge>Configurable Commercial Model</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink sm:text-5xl">
          SIMPLE OPTIONS. MORE WAYS TO WORK.
        </h1>
        <p className="mt-3 text-base text-navy-700">
          Explore the ways individuals and businesses can use WORKVERSE to discover opportunities,
          connect with talent and access workspaces.
        </p>
        {data?.disclaimer && (
          <p className="mt-3 rounded-xl border-2 border-ink bg-sticky/40 px-4 py-2.5 text-xs font-bold text-ink">
            {data.disclaimer}
          </p>
        )}
      </div>

      {/* Category Selector Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pricing categories">
        {[
          { key: 'CANDIDATE' as TabKey, label: 'Candidates' },
          { key: 'EMPLOYER' as TabKey, label: 'Employers' },
          { key: 'PROVIDER' as TabKey, label: 'Workspace Providers' },
          { key: 'BOOKINGS' as TabKey, label: 'Workspace Bookings' },
        ].map((item) => (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`rounded-full border-2 border-ink px-4 py-2 text-sm font-extrabold transition-all ${
              tab === item.key
                ? 'bg-cobalt text-white shadow-brutal-sm'
                : 'bg-white text-ink hover:bg-cream-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Plans Grid */}
      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl border-2 border-ink/20 bg-white" />
          ))}
        </div>
      ) : tab === 'BOOKINGS' ? (
        <Card className="p-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <Badge variant="cobalt">Transparent Breakdown</Badge>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-ink">
                How Workspace Booking Prices Work
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-navy-700">
                Each workspace provider configures their own hourly and daily rates in INR. Before
                confirming any booking, you always see:
              </p>
              <ul className="mt-4 space-y-2 text-sm font-semibold text-ink">
                {[
                  'Workspace base price',
                  'Selected duration (hourly, half-day or full-day)',
                  'Additional services, if selected',
                  'Taxes, where applicable',
                  'Platform fee, if configured',
                  'Total payable amount',
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" /> {line}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border-2 border-ink bg-cream-50 p-6 shadow-brutal-sm">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-cobalt">
                {data?.bookingExample.label || 'Illustrative Workspace Booking Example'}
              </p>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Workspace base price</span>
                  <span className="font-bold text-ink">₹{data?.bookingExample.basePrice ?? 250}/day</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Duration</span>
                  <span className="font-bold text-ink">{data?.bookingExample.durationLabel ?? '1 day'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Additional fees</span>
                  <span className="font-bold text-ink">₹{data?.bookingExample.additionalFees ?? 0}</span>
                </div>
                <div className="border-t-2 border-dashed border-ink/30 pt-3 flex justify-between text-base">
                  <span className="font-extrabold text-ink">Illustrative total</span>
                  <span className="font-display font-extrabold text-cobalt">
                    ₹{data?.bookingExample.total ?? 250}
                  </span>
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-600">
                {data?.bookingExample.note}
              </p>
              <Link to="/workspaces" className="mt-5 inline-block w-full">
                <Button variant="sticky" className="w-full">
                  Explore Workspaces <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      ) : (
        <div className={`grid gap-6 ${currentPlans.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
          {currentPlans.map((plan) => (
            <Card
              key={plan.id}
              className={`p-6 flex flex-col justify-between ${
                plan.isAvailable ? 'bg-white' : 'bg-cream-50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full border border-ink px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      plan.isAvailable ? 'bg-mint text-ink' : 'bg-sticky text-ink'
                    }`}
                  >
                    {plan.badgeLabel || (plan.isAvailable ? 'Available' : 'Planned')}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{plan.billingPeriod}</span>
                </div>
                <h2 className="mt-3 font-display text-xl font-extrabold text-ink">{plan.name}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{plan.description}</p>
                <p className="mt-4 font-display text-3xl font-extrabold text-ink">
                  {plan.price === 0 ? '₹0' : plan.price ? `₹${plan.price}` : 'TBD'}
                  {plan.price === 0 && (
                    <span className="ml-1.5 text-xs font-bold text-slate-500">Free account</span>
                  )}
                </p>

                <ul className="mt-5 space-y-2 text-xs font-semibold text-ink">
                  {plan.features.map((f) => (
                    <li key={f.id} className="flex items-start gap-2">
                      {f.availabilityStatus === 'AVAILABLE' ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      ) : (
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      )}
                      <span>
                        {f.featureName}{' '}
                        {f.availabilityStatus === 'PLANNED' && (
                          <span className="text-[10px] font-extrabold uppercase text-amber-800">
                            (Planned)
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to={
                  plan.isAvailable
                    ? `/register?role=${tab === 'PROVIDER' ? 'PROVIDER' : tab === 'EMPLOYER' ? 'COMPANY' : 'CANDIDATE'}`
                    : '/contact'
                }
                className="mt-6 block"
              >
                <Button variant={plan.isAvailable ? 'sticky' : 'outline'} size="sm" className="w-full">
                  {plan.isAvailable ? 'Get Started' : 'Ask About Planned Access'}
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}

      {/* Feature Comparison Table */}
      <Card className="p-6 overflow-x-auto">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-cobalt" />
          <h2 className="font-display text-xl font-extrabold text-ink">Feature Comparison</h2>
        </div>
        <table className="mt-4 w-full min-w-[600px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b-2 border-ink">
              <th className="py-2.5 pr-4 font-extrabold text-ink">Capability</th>
              <th className="py-2.5 px-3 font-extrabold text-ink">Candidate</th>
              <th className="py-2.5 px-3 font-extrabold text-ink">Employer</th>
              <th className="py-2.5 pl-3 font-extrabold text-ink">Workspace Provider</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/15 font-medium text-navy-700">
            {[
              ['One shared WORKVERSE account', 'Available', 'Available', 'Available'],
              ['Profile & privacy controls', 'Available', 'Available', 'Available'],
              ['Discover / invite talent', 'Get invited', 'Available', '—'],
              ['DeskShare floor map & booking', 'Book desks', 'List unused desks', 'Full inventory'],
              ['QR/code check-in & check-out', 'Pass holder', 'Host / member', 'Verify entry & exit'],
              ['Commercial subscriptions', 'Planned (optional)', 'TBD / Configurable', 'TBD / Configurable'],
            ].map(([cap, c, e, p]) => (
              <tr key={cap}>
                <td className="py-2.5 pr-4 font-bold text-ink">{cap}</td>
                <td className="py-2.5 px-3">{c}</td>
                <td className="py-2.5 px-3">{e}</td>
                <td className="py-2.5 pl-3">{p}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Pricing FAQs */}
      <Card className="p-6">
        <h2 className="font-display text-xl font-extrabold text-ink">Pricing FAQs</h2>
        <div className="mt-4 space-y-2">
          {(data?.faqs || []).map((f, idx) => (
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
      <div className="rounded-3xl border-2 border-ink bg-cobalt p-10 text-center text-white shadow-brutal">
        <h2 className="font-display text-3xl font-extrabold">CHOOSE YOUR WAY INTO WORKVERSE.</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/register"><Button variant="sticky" size="lg">Get Started</Button></Link>
          <Link to="/workspaces"><Button variant="outline" size="lg">Explore Workspaces</Button></Link>
          <Link to="/contact"><Button variant="outline" size="lg">Contact Us</Button></Link>
        </div>
      </div>
    </div>
  );
}
