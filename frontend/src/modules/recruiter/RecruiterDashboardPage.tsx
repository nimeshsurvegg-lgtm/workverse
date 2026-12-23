import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

interface RecruiterDashPayload {
  company: { id: string; name: string; location: string; industry: string; isVerified: boolean };
  recruiter: { fullName: string; title: string; isOwner: boolean };
  rangeDays: number;
  metrics: {
    activeRoles: number;
    candidatesViewed: number;
    shortlisted: number;
    invitationsSent: number;
    totalInvitations: number;
    pendingResponses: number;
    upcomingInterviews: number;
    completedInterviews: number;
    savedSearches: number;
  };
  campaigns: { id: string; title: string; department: string; location: string; isActive: boolean; invitationsCount: number }[];
  invitationBreakdown: Record<string, number>;
  upcomingInterviews: { id: string; candidateName: string; roleTitle: string; interviewType: string; scheduledAt: string | null; status: string }[];
  teamActivity: { id: string; title: string; subtitle: string; at: string }[];
  pendingActions: { id: string; type: string; title: string; subtitle: string; link: string }[];
  refreshedAt: string;
}

export function RecruiterDashboardPage() {
  const [range, setRange] = useState<1 | 7 | 30 | 90>(30);
  const [data, setData] = useState<RecruiterDashPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<RecruiterDashPayload>(`/recruiter/dashboard?range=${range}`)
      .then((res) => {
        setData(res);
        setError('');
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [range]);

  if (loading && !data) {
    return (
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading recruiter workspace...
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <Card className="p-8 text-center">
          <p className="font-bold text-red-700">{error || 'Unable to load recruiter dashboard.'}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="rounded-3xl border-2 border-ink bg-ink p-6 text-cream-50 shadow-brutal sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sticky/60 bg-sticky px-3 py-0.5 text-[10px] font-extrabold uppercase text-ink">
                <Building2 className="h-3 w-3" /> {data.company.name}
              </span>
              {data.company.isVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-mint px-2.5 py-0.5 text-[10px] font-extrabold text-mint">
                  <ShieldCheck className="h-3 w-3" /> Verified Company
                </span>
              ) : (
                <span className="rounded-full border border-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                  Verification Pending
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              Your recruitment workspace, in focus.
            </h1>
            <p className="text-sm text-slate-300">
              {data.recruiter.fullName} · {data.recruiter.title} · {data.company.location}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/recruiter/talent">
              <Button variant="sticky" size="sm">
                <Search className="h-4 w-4" /> Discover Talent
              </Button>
            </Link>
            <Link to="/recruiter/invitations/new">
              <Button variant="outline" size="sm" className="text-ink">
                Invite Candidate <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Date Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-slate-600">
          Metrics for last {data.rangeDays} day{data.rangeDays === 1 ? '' : 's'} · Refreshed{' '}
          {new Date(data.refreshedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </p>
        <div className="inline-flex rounded-full border-2 border-ink bg-white p-0.5 text-xs font-extrabold">
          {([1, 7, 30, 90] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-3 py-1 transition-colors ${range === r ? 'bg-cobalt text-white' : 'text-ink hover:bg-cream-100'}`}
            >
              {r === 1 ? 'Today' : `${r}d`}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Roles', value: data.metrics.activeRoles, to: '/recruiter/team-settings', icon: Briefcase },
          { label: 'Profiles Viewed', value: data.metrics.candidatesViewed, to: '/recruiter/talent', icon: Users },
          { label: 'Shortlisted', value: data.metrics.shortlisted, to: '/recruiter/shortlists', icon: CheckCircle2 },
          { label: 'Pending Responses', value: data.metrics.pendingResponses, to: '/recruiter/interviews', icon: Clock },
          { label: 'Invitations Sent', value: data.metrics.invitationsSent, to: '/recruiter/interviews', icon: ArrowRight },
          { label: 'Upcoming Interviews', value: data.metrics.upcomingInterviews, to: '/recruiter/interviews', icon: Calendar },
          { label: 'Completed Interviews', value: data.metrics.completedInterviews, to: '/recruiter/analytics', icon: CheckCircle2 },
          { label: 'Saved Searches', value: data.metrics.savedSearches, to: '/recruiter/talent', icon: Search },
        ].map((m) => (
          <Link key={m.label} to={m.to} className="block">
            <Card className="bg-cream-50 p-4 transition-all hover:bg-white">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>{m.label}</span>
                <m.icon className="h-4 w-4 text-cobalt" />
              </div>
              <p className="mt-1 font-display text-3xl font-extrabold text-ink">{m.value}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Interviews + Pending Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-ink">Upcoming Interviews</h2>
            <Link to="/recruiter/interviews" className="text-xs font-extrabold text-cobalt hover:underline">Manage all →</Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {data.upcomingInterviews.length === 0 ? (
              <p className="rounded-xl border border-dashed border-ink/20 bg-cream-50 p-5 text-center text-xs text-slate-500">
                No upcoming interviews scheduled yet.
              </p>
            ) : (
              data.upcomingInterviews.map((i) => (
                <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/20 bg-cream-50 p-3 text-xs">
                  <div>
                    <p className="font-display text-sm font-extrabold text-ink">{i.candidateName}</p>
                    <p className="text-slate-600">{i.roleTitle} · {i.interviewType}</p>
                  </div>
                  <Badge className="bg-mint text-ink">
                    {i.scheduledAt ? new Date(i.scheduledAt).toLocaleDateString('en-IN') : i.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-extrabold text-ink">Pending Actions</h2>
          <div className="mt-4 space-y-2.5">
            {data.pendingActions.length === 0 ? (
              <p className="text-xs text-slate-500">You&apos;re all caught up!</p>
            ) : (
              data.pendingActions.map((a) => (
                <Link key={a.id} to={a.link} className="block rounded-xl border border-ink/20 bg-sticky/40 p-3 text-xs hover:bg-sticky">
                  <p className="font-extrabold text-ink">{a.title}</p>
                  <p className="text-ink/75">{a.subtitle}</p>
                </Link>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Team Activity */}
      <Card className="p-6">
        <h2 className="font-display text-lg font-extrabold text-ink">Organisation Team Activity</h2>
        <div className="mt-3 space-y-2 text-xs">
          {data.teamActivity.length === 0 ? (
            <p className="text-slate-500">No recruitment activity recorded yet.</p>
          ) : (
            data.teamActivity.map((ev) => (
              <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/15 bg-cream-50 px-3 py-2">
                <span className="font-bold text-ink">{ev.title} — <span className="text-slate-600">{ev.subtitle}</span></span>
                <span className="text-slate-500">{new Date(ev.at).toLocaleDateString('en-IN')}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
