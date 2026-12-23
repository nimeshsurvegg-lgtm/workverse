import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/services/api';

type Audience = 'professionals' | 'employers' | 'providers' | 'corporate';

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
  plans: Record<Audience, PlanItem[]>;
}

export function PricingPage() {
  const [audience, setAudience] = useState<Audience>('employers');
  const [data, setData] = useState<PlansResponse | null>(null);

  useEffect(() => {
    apiRequest<PlansResponse>('/public/plans')
      .then((res) => setData(res))
      .catch(() => {});
  }, []);

  const currentPlans = data?.plans[audience] || [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div>
        <Badge>Proposed Launch Pricing (Excl. 18% GST)</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink sm:text-5xl">
          Transparent Launch Pricing in INR
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-navy-700">
          All prices exclude applicable GST ({data?.gstPercent ?? 18}%). Workspace customer platform
          convenience fee is <strong>₹{data?.customerBookingFeeInr ?? 0}</strong> during Phase 1
          launch.{' '}
          {data?.gatewayConfigured
            ? 'Payment gateway is configured.'
            : 'Prototype / demo mode: no live payment gateway charges occur.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { k: 'professionals' as Audience, label: 'Candidates' },
          { k: 'employers' as Audience, label: 'Recruiters & Employers' },
          { k: 'providers' as Audience, label: 'Workspace Providers' },
          { k: 'corporate' as Audience, label: 'Corporate (Hybrid)' },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setAudience(t.k)}
            className={`rounded-full border-2 border-ink px-4 py-2 text-xs font-extrabold ${
              audience === t.k ? 'bg-cobalt text-white shadow-brutal-sm' : 'bg-white text-ink hover:bg-cream-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={`grid gap-5 ${currentPlans.length >= 3 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2 max-w-4xl'}`}>
        {currentPlans.map((p) => (
          <Card key={p.id} className="flex flex-col justify-between p-6">
            <div>
              <Badge className={p.priceInr === 0 ? 'bg-mint text-ink' : 'bg-sticky text-ink'}>
                {p.badge}
              </Badge>
              <h2 className="mt-3 font-display text-xl font-extrabold text-ink">{p.name}</h2>
              <p className="mt-2 font-display text-3xl font-extrabold text-cobalt">
                {p.priceInr === 0 ? '₹0' : p.priceInr !== null ? `₹${p.priceInr.toLocaleString('en-IN')}` : 'Custom'}
              </p>
              <p className="text-xs font-bold text-slate-500">{p.billing}</p>
              {p.annualPriceInr ? (
                <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                  Annual: ₹{p.annualPriceInr.toLocaleString('en-IN')}/yr
                </p>
              ) : null}
              <ul className="mt-4 space-y-2 text-xs text-navy-700">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              to={`/register?intent=${audience === 'providers' ? 'provider' : audience === 'professionals' ? 'candidate' : 'company'}`}
              className="mt-6 block"
            >
              <Button variant={p.priceInr === 0 ? 'sticky' : 'navy'} size="sm" className="w-full">
                {p.priceInr === 0 ? 'Get Started' : 'Continue'}
              </Button>
            </Link>
          </Card>
        ))}
      </div>

      {/* Practical Commission Example */}
      <Card className="p-6">
        <h2 className="font-display text-xl font-extrabold text-ink">
          Practical Commission Example (Hot Desk, 1 Day)
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded-xl border border-ink/20 bg-cream-50 p-3">
            <p className="text-slate-500">Provider Rate</p>
            <p className="mt-0.5 font-display text-lg font-extrabold text-ink">₹300</p>
          </div>
          <div className="rounded-xl border border-ink/20 bg-cream-50 p-3">
            <p className="text-slate-500">Customer Pays (incl. 18% GST)</p>
            <p className="mt-0.5 font-display text-lg font-extrabold text-ink">₹354</p>
            <p className="text-[10px] text-emerald-700 font-bold">₹0 convenience fee</p>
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

      <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5 text-xs font-semibold text-navy-700">
        <strong>Legal &amp; Tax Review Note:</strong> Prices shown are proposed launch tiers
        (excl. 18% GST). Platform vs. operator liability, GST/TCS e-commerce operator obligations
        (Sec 52 CGST Act), and DPDP Act 2023 notices must be reviewed by a qualified Indian CA /
        lawyer before accepting live payments.
      </div>
    </div>
  );
}
