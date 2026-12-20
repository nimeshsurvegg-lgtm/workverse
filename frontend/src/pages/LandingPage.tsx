import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { apiRequest } from '@/services/api';
import { CandidateProfile, Workspace } from '@/types';
import { formatCurrency, formatSalaryRange, getInitials } from '@/utils/format';

export function LandingPage() {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [quickMode, setQuickMode] = useState<'spaces' | 'talent'>('spaces');
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    apiRequest<{ candidates: CandidateProfile[] }>('/recruitment/candidates?limit=6')
      .then((res) => setCandidates(res.candidates.slice(0, 3)))
      .catch(() => {});
    apiRequest<{ workspaces: Workspace[] }>('/deskshare/workspaces?limit=12')
      .then((res) => setWorkspaces(res.workspaces.slice(0, 6)))
      .catch(() => {});
  }, []);

  const deskRows =
    workspaces.length > 0
      ? workspaces.slice(0, 5).map((ws, idx) => ({
          id: ws.id,
          name: ws.name.replace('[DEMO] ', ''),
          desks: ws.listings.reduce((s, l) => s + l.capacity, 0) || idx + 2,
          price: ws.minPricePerDay || 290,
          currency: ws.listings[0]?.currency || 'INR',
          highlight: idx === 0 || idx === 3,
        }))
      : [
          { id: '1', name: 'Kintsugi Design Lab', desks: 8, price: 290, currency: 'INR', highlight: true },
          { id: '2', name: 'Workbench Pune', desks: 6, price: 275, currency: 'INR', highlight: false },
        ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero — Reference Neo-Swiss Cream Grid Composition */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-sticky px-3.5 py-1 text-xs font-extrabold text-ink shadow-brutal-sm">
              <Sparkles className="h-3.5 w-3.5" />
              ONE ACCOUNT · TWO MARKETPLACES
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Your Work. Your Space.{' '}
              <span className="inline-block rounded-xl border-2 border-ink bg-sticky px-2.5 py-0.5 shadow-brutal-sm">
                Your Next Opportunity.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-navy-700 sm:text-lg">
              <strong>Reverse Recruitment</strong> connects you directly with verified hiring teams,
              while <strong>DeskShare</strong> lets you book quiet, hiring-friendly desks and
              meeting rooms across India in seconds.
            </p>

            <div className="rounded-2xl border-2 border-ink bg-cobalt p-6 text-white shadow-brutal">
              <p className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Khaali desk dhundo.
              </p>
              <p className="mt-1 text-sm font-medium text-blue-100">
                Find an empty desk or get invited to your next role.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/workspaces">
                  <Button variant="sticky" size="lg">
                    <Building2 className="h-4 w-4" />
                    Find a Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/talent">
                  <Button variant="outline" size="lg">
                    <Briefcase className="h-4 w-4" />
                    Explore Talent
                  </Button>
                </Link>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = encodeURIComponent(quickQuery.trim());
                if (quickMode === 'talent') {
                  navigate(q ? `/talent?search=${q}` : '/talent');
                } else {
                  navigate(q ? `/workspaces?city=${q}` : '/workspaces');
                }
              }}
              className="flex flex-col gap-2 rounded-2xl border-2 border-ink bg-cream-50 p-2 shadow-brutal sm:flex-row sm:items-center"
            >
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setQuickMode('spaces')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ${quickMode === 'spaces' ? 'bg-cobalt text-white' : 'text-ink'}`}
                >
                  Spaces
                </button>
                <button
                  type="button"
                  onClick={() => setQuickMode('talent')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ${quickMode === 'talent' ? 'bg-sticky text-ink' : 'text-ink'}`}
                >
                  Talent
                </button>
              </div>
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder={quickMode === 'spaces' ? 'Search Mumbai, Pune...' : 'Search React, TypeScript...'}
                className="flex-1 bg-transparent px-2 py-1.5 text-sm font-medium text-ink focus:outline-none"
              />
              <Button type="submit" variant="navy" size="sm">Search</Button>
            </form>
          </div>

          <div className="space-y-5 lg:col-span-6">
            {/* Desk Pass Ticket */}
            <div className="rounded-2xl border-2 border-ink bg-white p-5 shadow-brutal">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    TODAY&apos;S DESK PASS
                  </p>
                  <p className="font-display text-xl font-extrabold text-ink">Kintsugi Design Lab</p>
                  <p className="text-xs text-slate-600">Bandra West · Mumbai</p>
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

            {/* Sticky Yellow Offer */}
            <div className="rounded-2xl border-2 border-ink bg-sticky p-5 shadow-brutal">
              <p className="font-display text-lg font-extrabold text-ink">
                Banyan Technologies wants to interview you · ₹9–13 LPA
              </p>
              <Link to="/talent" className="mt-2 inline-block text-xs font-extrabold text-ink underline">
                View offer →
              </Link>
            </div>

            {/* Desk Inventory Preview */}
            <div className="rounded-2xl border-2 border-ink bg-white p-4 shadow-brutal space-y-2">
              {deskRows.map((row) => (
                <div key={row.id} className="flex items-center justify-between rounded-xl border border-ink/20 bg-cream-50 px-3 py-2 text-xs">
                  <span className="font-extrabold text-ink">{row.name}</span>
                  <span className={`rounded-lg border border-ink px-2 py-0.5 font-extrabold ${row.highlight ? 'bg-sticky' : 'bg-white'}`}>
                    {row.desks} desks · {formatCurrency(row.price, row.currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Talent */}
      {candidates.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <Badge>Reverse Recruitment</Badge>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">Featured Candidates</h2>
            </div>
            <Link to="/talent" className="text-xs font-extrabold text-cobalt hover:underline">
              Explore All Talent →
            </Link>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {candidates.map((c) => (
              <Card key={c.id} className="p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-sticky text-xs font-extrabold text-ink">
                    {getInitials(c.user.fullName)}
                  </div>
                  <div>
                    <p className="font-display text-base font-extrabold text-ink">{c.user.fullName}</p>
                    <p className="text-xs text-slate-600">{c.headline}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs font-bold text-cobalt">
                  {formatSalaryRange(c.expectedSalaryMin, c.expectedSalaryMax, c.salaryCurrency)}
                </p>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
