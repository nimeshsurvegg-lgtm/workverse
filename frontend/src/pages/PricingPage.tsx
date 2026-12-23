import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calculator, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  AnimatedAccordionBody,
  FadeUp,
  LiftCard,
  TextReveal,
} from '@/components/MotionPrimitives';
import { apiRequest } from '@/services/api';

type Audience = 'candidates' | 'recruiters' | 'customers' | 'providers' | 'corporate';
type ApiAudience = 'professionals' | 'employers' | 'providers' | 'corporate';

interface PlanItem {
  id: string;
  name: string;
  badge: string;
  priceInr: number | null;
  annualPriceInr?: number | null;
  billing: string;
  features: string[];
}

interface PlansResponse {
  gstPercent: number;
  customerBookingFeeInr: number;
  gatewayConfigured: boolean;
  plans: Record<ApiAudience, PlanItem[]>;
}

const CUSTOMER_PLANS: PlanItem[] = [
  {
    id: 'ws-payg',
    name: 'Pay-As-You-Book',
    badge: 'Phase 1 Launch',
    priceInr: 0,
    billing: '₹0 platform fee / booking',
    features: [
      'Search hot desks, cabins & meeting rooms',
      'Inspect real floor maps & exact desk numbers',
      'Transparent base rate + 18% GST before checkout',
      'Full booking history, passes & cancellation tracking',
    ],
  },
  {
    id: 'ws-pack',
    name: 'Flexi Day-Pass Pack',
    badge: 'Planned Option',
    priceInr: null,
    billing: 'Custom bundle (post-launch)',
    features: [
      'Prepaid multi-day bundles across participating spaces',
      'Shared receipt summary for freelancers & consultants',
      'Priority waitlist alerts when popular desks open',
    ],
  },
];

const AUDIENCE_TABS: { k: Audience; label: string }[] = [
  { k: 'candidates', label: 'Candidates' },
  { k: 'recruiters', label: 'Recruiters' },
  { k: 'customers', label: 'Workspace Customers' },
  { k: 'providers', label: 'Workspace Providers' },
  { k: 'corporate', label: 'Corporate Customers' },
];

export function PricingPage() {
  const [audience, setAudience] = useState<Audience>('recruiters');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [data, setData] = useState<PlansResponse | null>(null);
  const [deskRate, setDeskRate] = useState(300);
  const [monthlyBookings, setMonthlyBookings] = useState(40);
  const [commissionPct] = useState(10);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    apiRequest<PlansResponse>('/public/plans')
      .then((res) => setData(res))
      .catch(() => {});
  }, []);

  const gstPercent = data?.gstPercent ?? 18;

  const getPlansForAudience = (): PlanItem[] => {
    if (audience === 'customers') return CUSTOMER_PLANS;
    const mapped: ApiAudience =
      audience === 'candidates'
        ? 'professionals'
        : audience === 'recruiters'
          ? 'employers'
          : audience;
    return data?.plans[mapped] || [];
  };

  const currentPlans = getPlansForAudience();

  const grossBookingValue = deskRate * monthlyBookings;
  const gstAmount = Math.round(grossBookingValue * (gstPercent / 100));
  const customerTotal = grossBookingValue + gstAmount;
  const platformCommission = Math.round(grossBookingValue * (commissionPct / 100));
  const estProviderPayout = grossBookingValue - platformCommission;

  const pricingFaqs = [
    {
      q: 'Are these prices final or proposed launch rates?',
      a: 'All figures shown are proposed WORKVERSE launch pricing in INR (excluding 18% GST). Live payment billing is not active during prototype mode.',
    },
    {
      q: 'How do upgrades and downgrades work?',
      a: 'Upgrades take effect immediately with pro-rated billing once live invoicing is enabled. Downgrades apply cleanly at the next monthly or annual renewal cycle.',
    },
    {
      q: 'Do workspace customers pay a hidden booking fee?',
      a: 'No. Phase 1 launch convenience fee is ₹0. Customers see the base desk rate plus applicable 18% GST clearly before confirmation.',
    },
    {
      q: 'When is provider commission deducted?',
      a: 'Only on completed bookings at the 10% launch rate. There is ₹0 upfront cost to create a listing and map your floor inventory.',
    },
  ];

  const intentForAudience =
    audience === 'providers'
      ? 'provider'
      : audience === 'candidates' || audience === 'customers'
        ? 'candidate'
        : 'company';

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <Badge className="bg-sticky text-ink">
            Proposed Launch Pricing · Excl. {gstPercent}% GST
          </Badge>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
            <TextReveal text="Transparent launch pricing in INR." />
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-navy-700">
            Workspace customer launch convenience fee is{' '}
            <strong>₹{data?.customerBookingFeeInr ?? 0}</strong>.{' '}
            {data?.gatewayConfigured
              ? 'Payment gateway is configured.'
              : 'Prototype / demo mode: no live card charges occur.'}
          </p>
        </div>

        {/* Monthly / Annual Toggle */}
        <div className="inline-flex shrink-0 items-center rounded-full border-2 border-ink bg-cream-50 p-1 shadow-brutal-sm">
          {(['monthly', 'annual'] as const).map((cycle) => (
            <button
              key={cycle}
              type="button"
              onClick={() => setBillingCycle(cycle)}
              className={`rounded-full px-4 py-1.5 text-xs font-extrabold capitalize transition-colors ${
                billingCycle === cycle ? 'bg-cobalt text-white' : 'text-ink hover:bg-cream-200'
              }`}
            >
              {cycle === 'annual' ? 'Annual (Est. Savings)' : 'Monthly'}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Audience Tabs */}
      <div className="flex flex-wrap gap-2">
        {AUDIENCE_TABS.map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setAudience(t.k)}
            className={`relative rounded-full border-2 border-ink px-4 py-2 text-xs font-extrabold transition-colors ${
              audience === t.k ? 'text-white' : 'bg-white text-ink hover:bg-cream-100'
            }`}
          >
            {audience === t.k && (
              <motion.span
                layoutId="pricing-tab-pill"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 -z-0 rounded-full bg-cobalt shadow-brutal-sm"
              />
            )}
            <span className="relative z-10">{t.label}</span>
          </button>
        ))}
      </div>

      {/* Plan Cards */}
      <div
        className={`grid gap-5 ${
          currentPlans.length >= 3
            ? 'md:grid-cols-2 lg:grid-cols-4'
            : 'max-w-4xl md:grid-cols-2'
        }`}
      >
        {currentPlans.length === 0 ? (
          <Card className="p-6 text-sm text-slate-600 md:col-span-2">
            Loading launch plans from `/api/public/plans`…
          </Card>
        ) : (
          currentPlans.map((p) => {
            const displayPrice =
              billingCycle === 'annual' && p.annualPriceInr
                ? `₹${p.annualPriceInr.toLocaleString('en-IN')}`
                : p.priceInr === 0
                  ? '₹0'
                  : p.priceInr !== null
                    ? `₹${p.priceInr.toLocaleString('en-IN')}`
                    : 'Custom';
            const billingLabel =
              billingCycle === 'annual' && p.annualPriceInr ? 'per year (excl. GST)' : p.billing;

            return (
              <LiftCard key={p.id} className="h-full">
                <Card className="flex h-full flex-col justify-between p-6">
                  <div>
                    <Badge className={p.priceInr === 0 ? 'bg-mint text-ink' : 'bg-sticky text-ink'}>
                      {p.badge}
                    </Badge>
                    <h2 className="mt-3 font-display text-xl font-extrabold text-ink">{p.name}</h2>
                    <p className="mt-2 font-display text-3xl font-extrabold text-cobalt">
                      {displayPrice}
                    </p>
                    <p className="text-xs font-bold text-slate-500">{billingLabel}</p>
                    <ul className="mt-4 space-y-2 text-xs text-navy-700">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link to={`/register?intent=${intentForAudience}`} className="mt-6 block">
                    <Button variant={p.priceInr === 0 ? 'sticky' : 'navy'} size="sm" className="w-full">
                      {p.priceInr === 0 ? 'Get Started' : 'Continue'}
                    </Button>
                  </Link>
                </Card>
              </LiftCard>
            );
          })
        )}
      </div>

      {/* Quick Cross-Persona Comparison Table */}
      <FadeUp>
        <Card className="overflow-hidden p-0">
          <div className="border-b-2 border-ink bg-cream-100 px-6 py-4">
            <h2 className="font-display text-xl font-extrabold text-ink">
              At-a-Glance Model Comparison
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-ink/20 bg-white font-display font-extrabold text-ink">
                <tr>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Upfront Cost</th>
                  <th className="px-6 py-3">Primary Charge</th>
                  <th className="px-6 py-3">GST Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 bg-cream-50 font-semibold text-navy-700">
                <tr>
                  <td className="px-6 py-3 font-extrabold text-ink">Candidate</td>
                  <td className="px-6 py-3">₹0</td>
                  <td className="px-6 py-3">Free forever (core discovery &amp; invites)</td>
                  <td className="px-6 py-3">Not applicable</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-extrabold text-ink">Recruiter / Employer</td>
                  <td className="px-6 py-3">₹1,999/mo (Starter)</td>
                  <td className="px-6 py-3">Monthly or annual subscription</td>
                  <td className="px-6 py-3">Excl. 18% GST</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-extrabold text-ink">Workspace Customer</td>
                  <td className="px-6 py-3">₹0 convenience fee</td>
                  <td className="px-6 py-3">Desk rate × duration booked</td>
                  <td className="px-6 py-3">Shown incl. 18% GST</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-extrabold text-ink">Workspace Provider</td>
                  <td className="px-6 py-3">₹0 listing fee</td>
                  <td className="px-6 py-3">10% commission on completed bookings</td>
                  <td className="px-6 py-3">Pre-TDS/TCS if applicable</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-extrabold text-ink">Corporate (Hybrid)</td>
                  <td className="px-6 py-3">Custom quote</td>
                  <td className="px-6 py-3">Unified hiring + office monetization</td>
                  <td className="px-6 py-3">Excl. 18% GST</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </FadeUp>

      {/* Interactive Provider Commission Calculator */}
      <FadeUp>
        <Card className="bg-cream-50 p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-ink">
              <Calculator className="h-5 w-5 text-cobalt" /> Interactive DeskShare Commission Calculator
            </h2>
            <Badge className="bg-sticky text-ink">Illustrative Estimate</Badge>
          </div>
          <p className="mt-1 text-xs text-navy-700">
            Estimate a single day-pass or monthly provider revenue using the proposed 10% launch
            commission and {gstPercent}% GST.
          </p>

          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold text-ink">
                  <label htmlFor="desk-rate-slider">Average Desk Rate (₹/day)</label>
                  <span>₹{deskRate.toLocaleString('en-IN')}</span>
                </div>
                <input
                  id="desk-rate-slider"
                  type="range"
                  min={150}
                  max={1200}
                  step={25}
                  value={deskRate}
                  onChange={(e) => setDeskRate(Number(e.target.value))}
                  className="mt-2 w-full accent-cobalt"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-ink">
                  <label htmlFor="bookings-slider">Completed Bookings / Month</label>
                  <span>{monthlyBookings} bookings</span>
                </div>
                <input
                  id="bookings-slider"
                  type="range"
                  min={1}
                  max={250}
                  step={1}
                  value={monthlyBookings}
                  onChange={(e) => setMonthlyBookings(Number(e.target.value))}
                  className="mt-2 w-full accent-cobalt"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border-2 border-ink bg-white p-3.5">
                <p className="text-slate-500">Gross Desk Value</p>
                <p className="mt-1 font-display text-xl font-extrabold text-ink">
                  ₹{grossBookingValue.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-xl border-2 border-ink bg-white p-3.5">
                <p className="text-slate-500">Customer Total (incl. GST)</p>
                <p className="mt-1 font-display text-xl font-extrabold text-ink">
                  ₹{customerTotal.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-xl border-2 border-ink bg-white p-3.5">
                <p className="text-slate-500">Platform Commission (10%)</p>
                <p className="mt-1 font-display text-xl font-extrabold text-cobalt">
                  ₹{platformCommission.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-xl border-2 border-ink bg-sticky p-3.5">
                <p className="text-ink/70">Est. Net Provider Payout</p>
                <p className="mt-1 font-display text-xl font-extrabold text-ink">
                  ₹{estProviderPayout.toLocaleString('en-IN')}
                </p>
                <p className="text-[10px] font-semibold text-ink/70">Pre-TDS/TCS if applicable</p>
              </div>
            </div>
          </div>
        </Card>
      </FadeUp>

      {/* Practical Single Transaction Example */}
      <Card className="p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">
          Practical Single-Booking Example (Hot Desk, 1 Day)
        </h2>
        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-xl border border-ink/20 bg-cream-50 p-3">
            <p className="text-slate-500">Provider Rate</p>
            <p className="mt-0.5 font-display text-lg font-extrabold text-ink">₹300</p>
          </div>
          <div className="rounded-xl border border-ink/20 bg-cream-50 p-3">
            <p className="text-slate-500">Customer Pays (incl. 18% GST)</p>
            <p className="mt-0.5 font-display text-lg font-extrabold text-ink">₹354</p>
            <p className="text-[10px] font-bold text-emerald-700">₹0 convenience fee</p>
          </div>
          <div className="rounded-xl border border-ink/20 bg-cream-50 p-3">
            <p className="text-slate-500">Platform Commission (10%)</p>
            <p className="mt-0.5 font-display text-lg font-extrabold text-cobalt">₹30</p>
          </div>
          <div className="rounded-xl border border-ink/20 bg-sticky/60 p-3">
            <p className="text-ink/70">Est. Net Provider Payout</p>
            <p className="mt-0.5 font-display text-lg font-extrabold text-ink">~₹264–₹270</p>
            <p className="text-[10px] text-ink/70">Pre-TDS/TCS if applicable</p>
          </div>
        </div>
      </Card>

      {/* Pricing FAQ */}
      <FadeUp>
        <div className="space-y-2.5">
          <h2 className="font-display text-2xl font-extrabold text-ink">Pricing FAQs</h2>
          {pricingFaqs.map((f, idx) => (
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
      </FadeUp>

      <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5 text-xs font-semibold text-navy-700">
        <strong>Legal &amp; Tax Review Note:</strong> Prices shown are proposed launch tiers
        (excl. 18% GST). Platform vs. operator liability, GST/TCS e-commerce operator obligations
        (Sec 52 CGST Act), and DPDP Act 2023 notices must be reviewed by a qualified Indian CA /
        lawyer before accepting live payments.
      </div>
    </div>
  );
}
