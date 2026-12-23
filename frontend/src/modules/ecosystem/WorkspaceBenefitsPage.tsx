import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Loader2, MapPin, ShieldCheck, Wallet } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/format';

interface BenefitsPayload {
  eligible: boolean;
  company: { id: string; name: string; location: string; workspaceCredits: number; isVerified: boolean } | null;
  partners: { id: string; name: string; city: string; address: string; pricePerDay: number; isVerified: boolean }[];
}

export function WorkspaceBenefitsPage() {
  const [data, setData] = useState<BenefitsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<BenefitsPayload>('/ecosystem/benefits')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading workspace benefits...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <Badge variant="cobalt">Corporate Workspace Benefits</Badge>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
          Your workspace benefits. Wherever work takes you.
        </h1>
        <p className="mt-1 text-sm text-navy-700">
          Company-sponsored DeskShare allowances are non-withdrawable booking credits kept strictly
          private from recruitment workflows.
        </p>
      </div>

      {data.eligible && data.company ? (
        <Card className="rounded-3xl bg-ink p-7 text-cream-50 shadow-brutal">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sticky/60 bg-sticky px-3 py-0.5 text-[10px] font-extrabold uppercase text-ink">
                <Wallet className="h-3 w-3" /> Active Company Allowance
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">{data.company.name}</h2>
              <p className="text-xs text-slate-300">{data.company.location} · Eligible member</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-extrabold uppercase text-slate-400">Available Credits</p>
              <p className="font-display text-4xl font-extrabold text-sticky">
                {formatCurrency(data.company.workspaceCredits, 'INR')}
              </p>
            </div>
          </div>
          <p className="mt-4 rounded-xl border border-slate-700 bg-slate-900/90 p-3 text-xs text-slate-300">
            Credits are deducted atomically during eligible DeskShare bookings. Automated monthly
            payroll top-ups and tax-ledger exports require corporate billing integration.
          </p>
        </Card>
      ) : (
        <Card className="bg-cream-50 p-7">
          <div className="flex items-start gap-3">
            <Building2 className="mt-0.5 h-6 w-6 text-cobalt" />
            <div>
              <h2 className="font-display text-xl font-extrabold text-ink">
                No corporate workspace benefit programme linked
              </h2>
              <p className="mt-1 text-sm text-navy-700">
                Your company has not linked a corporate workspace allowance to your account yet. You
                can still book any DeskShare space directly.
              </p>
              <Link to="/deskshare" className="mt-4 inline-block">
                <Button variant="navy" size="sm">Browse Workspaces <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-4">
        <h2 className="font-display text-2xl font-extrabold text-ink">Participating Partner Spaces</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.partners.map((ws) => (
            <Card key={ws.id} className="flex flex-col justify-between bg-cream-50 p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-ink">{ws.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5" /> {ws.address}, {ws.city}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border-2 border-ink bg-sticky px-2 py-0.5 text-xs font-extrabold">
                    {formatCurrency(ws.pricePerDay, 'INR')}/day
                  </span>
                </div>
                {ws.isVerified && (
                  <p className="mt-2 inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Partner
                  </p>
                )}
              </div>
              <Link to={`/deskshare/workspaces/${ws.id}`} className="mt-4 block">
                <Button variant="navy" size="sm" className="w-full">Check Floor Map &amp; Book →</Button>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
