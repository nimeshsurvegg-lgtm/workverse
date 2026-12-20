import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  MapPin,
  Sparkles,
  Star,
  CalendarClock,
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
  const navigate = useNavigate();
  const [tab, setTab] = useState<'workspace' | 'talent'>('workspace');
  const [city, setCity] = useState('Mumbai');
  const [date, setDate] = useState(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
  const [spaceType, setSpaceType] = useState('HOT_DESK');
  const [roleQuery, setRoleQuery] = useState('');
  const [workspaces, setWorkspaces] = useState<FeaturedWorkspace[]>([]);

  useEffect(() => {
    apiRequest<{ workspaces: FeaturedWorkspace[] }>('/public/workspaces/featured')
      .then((res) => setWorkspaces(res.workspaces || []))
      .catch(() => {});
  }, []);

  const handleWorkspaceSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({ city, date, type: spaceType });
    try {
      sessionStorage.setItem('wv_pending_intent', JSON.stringify({ tab: 'workspace', city, date, spaceType }));
    } catch {
      // Ignore storage errors
    }
    navigate(`/deskshare/search?${params.toString()}`);
  };

  return (
    <div className="space-y-20 pb-20">
      {/* SCREEN 01 — HERO BANNER */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        <div className="space-y-8">
          <div className="max-w-4xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-sticky px-3.5 py-1 text-xs font-extrabold text-ink shadow-brutal-sm">
              <Sparkles className="h-3.5 w-3.5" />
              MUMBAI · NAVI MUMBAI · PUNE · INR (₹)
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Where Top Talent Gets Discovered and Modern Teams Share Space.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-navy-700 sm:text-lg">
              One unified ecosystem for reverse recruitment and on-demand workspace booking across
              Mumbai, Navi Mumbai, and Pune.
            </p>
          </div>

          {/* Dual Interactive Search Widget */}
          <div className="rounded-3xl border-2 border-ink bg-white p-5 shadow-brutal sm:p-6">
            <div className="mb-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTab('workspace')}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-4 py-1.5 text-xs font-extrabold transition-all ${
                  tab === 'workspace'
                    ? 'bg-cobalt text-white shadow-brutal-sm'
                    : 'bg-cream-50 text-ink hover:bg-cream-100'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" /> Find a Workspace
              </button>
              <button
                type="button"
                onClick={() => setTab('talent')}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-4 py-1.5 text-xs font-extrabold transition-all ${
                  tab === 'talent'
                    ? 'bg-sticky text-ink shadow-brutal-sm'
                    : 'bg-cream-50 text-ink hover:bg-cream-100'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" /> Explore Talent / Get Discovered
              </button>
            </div>

            {tab === 'workspace' ? (
              <form onSubmit={handleWorkspaceSearch} className="grid gap-3 md:grid-cols-12">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-xl border-2 border-ink bg-cream-50 px-3 py-2.5 text-sm font-bold text-ink md:col-span-3"
                >
                  <option value="Mumbai">Mumbai (BKC, Lower Parel, Andheri, Powai)</option>
                  <option value="Navi Mumbai">Navi Mumbai (Vashi, Airoli, Belapur)</option>
                  <option value="Pune">Pune (Hinjawadi, Kharadi, Baner, KP)</option>
                </select>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl border-2 border-ink bg-cream-50 px-3 py-2.5 text-sm font-bold text-ink md:col-span-3"
                />
                <select
                  value={spaceType}
                  onChange={(e) => setSpaceType(e.target.value)}
                  className="rounded-xl border-2 border-ink bg-cream-50 px-3 py-2.5 text-sm font-bold text-ink md:col-span-3"
                >
                  <option value="HOT_DESK">Hot Desk</option>
                  <option value="DEDICATED_DESK">Dedicated Desk</option>
                  <option value="PRIVATE_OFFICE">Private Office</option>
                  <option value="MEETING_ROOM">Meeting Room</option>
                </select>
                <Button type="submit" variant="sticky" className="md:col-span-3 h-full">
                  Search Live Spaces <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            ) : (
              <div className="grid gap-3 md:grid-cols-12">
                <input
                  type="text"
                  value={roleQuery}
                  onChange={(e) => setRoleQuery(e.target.value)}
                  placeholder="Role or skill (e.g. React, Backend, Product Design)"
                  className="rounded-xl border-2 border-ink bg-cream-50 px-3 py-2.5 text-sm font-bold text-ink md:col-span-5"
                />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-xl border-2 border-ink bg-cream-50 px-3 py-2.5 text-sm font-bold text-ink md:col-span-3"
                >
                  <option value="Mumbai">Mumbai</option>
                  <option value="Navi Mumbai">Navi Mumbai</option>
                  <option value="Pune">Pune</option>
                </select>
                <div className="flex gap-2 md:col-span-4">
                  <Link to="/register?intent=candidate" className="flex-1">
                    <Button variant="sticky" className="w-full h-full">Join as Talent</Button>
                  </Link>
                  <Link to={`/recruiter/discover?skill=${encodeURIComponent(roleQuery)}`} className="flex-1">
                    <Button variant="navy" className="w-full h-full">Hire Talent</Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ECOSYSTEM VALUE PROPOSITION GRID */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: 'Reverse Recruitment',
              copy: 'Skip endless job boards. Build one verified profile, set granular privacy controls, and receive direct interview invitations from vetted companies.',
              icon: Briefcase,
              tone: 'bg-sticky',
              cta: { label: 'Explore Talent', to: '/recruiter/discover' },
            },
            {
              title: 'DeskShare On-Demand',
              copy: 'Book verified desks, private cabins, and boardrooms by the hour or day with instant QR access and real-time floor map selection.',
              icon: Building2,
              tone: 'bg-cobalt text-white',
              cta: { label: 'Browse Workspaces', to: '/deskshare' },
            },
            {
              title: 'Interview-to-Workspace Sync',
              copy: 'Scheduled for an in-person or remote interview? Automatically discover quiet, high-speed workspaces within 2 km of your interview venue.',
              icon: CalendarClock,
              tone: 'bg-white',
              cta: { label: 'See How It Syncs', to: '/ecosystem/interview-spaces' },
            },
          ].map((c) => {
            const dark = c.tone.includes('text-white');
            return (
              <Card key={c.title} className={`flex flex-col justify-between p-6 ${c.tone}`}>
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-white text-ink shadow-brutal-sm">
                    <c.icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 font-display text-xl font-extrabold">{c.title}</h2>
                  <p className={`mt-2 text-sm leading-relaxed ${dark ? 'text-blue-100' : 'text-navy-700'}`}>
                    {c.copy}
                  </p>
                </div>
                <Link to={c.cta.to} className="mt-5 inline-block">
                  <Button size="sm" variant={dark ? 'sticky' : 'outline'}>
                    {c.cta.label} →
                  </Button>
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      {/* FEATURED VERIFIED WORKSPACES (LIVE DB QUERY) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="cobalt">Live Database Inventory</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-ink">
              Featured Verified Workspaces
            </h2>
          </div>
          <Link to="/deskshare/search">
            <Button variant="outline" size="sm">View All Spaces →</Button>
          </Link>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {workspaces.length === 0 ? (
            <Card className="p-6 md:col-span-3 text-sm text-slate-600">
              No published workspaces loaded yet. Ensure the backend database is connected and seeded.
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
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(ws.facilities || []).slice(0, 3).map((f) => (
                      <span
                        key={f}
                        className="rounded-full border border-ink/25 bg-cream-50 px-2.5 py-0.5 text-[11px] font-semibold text-ink"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 flex items-center gap-1 text-xs font-bold text-ink">
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    {ws.reviewCount > 0 && ws.rating !== null
                      ? `${ws.rating} (${ws.reviewCount} verified reviews)`
                      : 'New Listing'}
                  </p>
                </div>
                <Link to={`/deskshare/workspaces/${ws.id}`} className="mt-4 block">
                  <Button variant="navy" size="sm" className="w-full">
                    Inspect Floor Map &amp; Book →
                  </Button>
                </Link>
              </Card>
            ))
          )}
        </div>
      </section>

      {/* ENTERPRISE & PROVIDER CALLOUT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border-2 border-ink bg-ink p-8 text-white shadow-brutal sm:p-10">
          <Badge className="bg-sticky text-ink">For Companies &amp; Operators</Badge>
          <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
            Monetize Idle Office Capacity or Scale Your Hiring.
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
            Turn unused desks into recurring revenue while discovering pre-vetted professionals in
            your city.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/register?intent=provider">
              <Button variant="sticky" size="lg">List Your Workspace</Button>
            </Link>
            <Link to="/register?intent=company">
              <Button variant="outline" size="lg">Register Your Company</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
