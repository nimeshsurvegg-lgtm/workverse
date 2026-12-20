import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/services/api';

type Audience = 'professionals' | 'employers' | 'providers';

interface PlanItem {
  id: string;
  name: string;
  badge: string;
  priceInr: number | null;
  billing: string;
  features: string[];
}

interface PlansResponse {
  gstPercent: number;
  gatewayConfigured: boolean;
  plans: Record<Audience, PlanItem[]>;
}

export function PricingPage() {
  const [audience, setAudience] = useState<Audience>('professionals');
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
        <Badge>Server-Configured Plans</Badge>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink sm:text-5xl">
          Pricing &amp; Commission Transparency
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-navy-700">
          All prices exclude applicable GST ({data?.gstPercent ?? 18}%).{' '}
          {data?.gatewayConfigured
            ? 'Payment gateway is configured.'
            : 'Sandbox / prototype mode: no live payment gateway charges are made.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { k: 'professionals' as Audience, label: 'Professionals & Candidates' },
          { k: 'employers' as Audience, label: 'Employers & Recruiters' },
          { k: 'providers' as Audience, label: 'Workspace Providers' },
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

      <div className={`grid gap-5 ${currentPlans.length >= 3 ? 'md:grid-cols-3' : 'max-w-2xl'}`}>
        {currentPlans.map((p) => (
          <Card key={p.id} className="flex flex-col justify-between p-6">
            <div>
              <Badge className={p.badge.includes('Free') ? 'bg-mint text-ink' : 'bg-sticky text-ink'}>
                {p.badge}
              </Badge>
              <h2 className="mt-3 font-display text-xl font-extrabold text-ink">{p.name}</h2>
              <p className="mt-2 font-display text-3xl font-extrabold text-cobalt">
                {p.priceInr === 0 ? '₹0' : p.priceInr !== null ? `₹${p.priceInr.toLocaleString('en-IN')}` : 'TBD'}
              </p>
              <p className="text-xs font-bold text-slate-500">{p.billing}</p>
              <ul className="mt-4 space-y-2 text-sm text-navy-700">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              to={`/register?intent=${audience === 'providers' ? 'provider' : audience === 'employers' ? 'company' : 'candidate'}`}
              className="mt-6 block"
            >
              <Button variant={p.badge.includes('Free') ? 'sticky' : 'navy'} size="sm" className="w-full">
                {p.badge.includes('Free') ? 'Create Free Account' : 'Continue to Onboarding'}
              </Button>
            </Link>
          </Card>
        ))}
      </div>

      <div className="rounded-2xl border-2 border-ink bg-cream-50 p-5 text-xs font-semibold text-navy-700">
        <strong>Commission &amp; Fee Transparency:</strong> All prices exclude applicable GST (18%).
        Subscriptions are activated strictly upon verified payment gateway confirmation. Workspace
        providers receive payouts net of platform commission after booking completion.
      </div>
    </div>
  );
}
