import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FadeUp } from '@/components/MotionPrimitives';

interface DashboardPayload {
  profile: {
    id: string;
    fullName: string;
    headline: string;
    preferredLocation: string;
    visibility: string;
    discoveryPaused: boolean;
    updatedAt: string;
    skillsCount: number;
    resumesCount: number;
    blockedCount: number;
  };
  completion: {
    total: number;
    items: {
      key: string;
      label: string;
      weight: number;
      earned: number;
      done: boolean;
      actionLink: string;
      hint: string;
    }[];
  };
  performance: {
    rangeDays: number;
    searchAppearances: number;
    profileOpenings: number;
    shortlistAdds: number;
    invitationsReceived: number;
    hasRecordedData: boolean;
  };
  invitationCounts: {
    pending: number;
    accepted: number;
    scheduled: number;
    reschedule: number;
    completed: number;
    total: number;
  };
  invitations: {
    id: string;
    roleTitle: string;
    salaryRange: string;
    interviewType: string;
    scheduledAt: string | null;
    status: string;
    company: { name: string; location: string; isVerified: boolean };
  }[];
  recentActivity: {
    id: string;
    type: string;
    title: string;
    subtitle: string;
    at: string;
    link: string;
  }[];
  recommendations: {
    type: string;
    title: string;
    reason: string;
    link: string;
  }[];
  unreadMessagesCount: number;
}

export function CandidateDashboardPage() {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<DashboardPayload>(`/candidate/dashboard?range=${range}`)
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
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your career dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <Card className="p-8 text-center">
          <p className="font-bold text-red-700">{error || 'Unable to load candidate dashboard.'}</p>
          <Button className="mt-4" variant="navy" onClick={() => setRange(30)}>Retry</Button>
        </Card>
      </div>
    );
  }

  const firstName = data.profile.fullName.split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (data.completion.total / 100) * circumference;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Editorial Welcome Hero */}
      <section className="rounded-3xl border-2 border-ink bg-sticky p-6 shadow-brutal sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-cream-50 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ink">
              <Sparkles className="h-3 w-3" /> {greeting}, {firstName}
            </span>
            <h1 className="font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
              Your next opportunity starts with a stronger profile.
            </h1>
            <p className="max-w-2xl text-sm text-ink/85">
              {data.profile.headline} · <span className="inline-flex items-center gap-1 font-bold"><MapPin className="h-3.5 w-3.5" /> {data.profile.preferredLocation}</span>
            </p>
            <p className="text-xs font-semibold text-ink/70">
              Last updated {new Date(data.profile.updatedAt).toLocaleDateString('en-IN')} ·{' '}
              {data.profile.discoveryPaused ? 'Discovery paused' : `Visibility: ${data.profile.visibility.replace(/_/g, ' ')}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to={`/talent/${data.profile.id}`}>
              <Button variant="outline" size="sm">View Public Profile</Button>
            </Link>
            <Link to="/candidate/profile">
              <Button variant="navy" size="sm">Edit Profile <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Completion + Visibility Asymmetric Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <FadeUp className="lg:col-span-7">
          <Card className="h-full bg-cream-50 p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative h-28 w-28 shrink-0">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 104 104">
                  <circle cx="52" cy="52" r={radius} fill="none" stroke="#E5DEC9" strokeWidth="10" />
                  <motion.circle
                    cx="52"
                    cy="52"
                    r={radius}
                    fill="none"
                    stroke="#1D4ED8"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: strokeOffset }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-extrabold text-ink">
                    {data.completion.total}%
                  </span>
                  <span className="text-[9px] font-bold uppercase text-slate-500">Complete</span>
                </div>
              </div>
              <div className="flex-1 space-y-1.5">
                <h2 className="font-display text-xl font-extrabold text-ink">
                  Weighted Profile Strength
                </h2>
                <p className="text-xs leading-relaxed text-navy-700">
                  Internships and academic projects count equally toward experience so students and
                  early-career professionals are never penalized.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {data.completion.items.map((item) => (
                <Link
                  key={item.key}
                  to={item.actionLink}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold transition-all ${
                    item.done
                      ? 'border-emerald-700/30 bg-mint/30 text-ink'
                      : 'border-ink/20 bg-white text-ink hover:border-ink hover:bg-sticky/30'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${item.done ? 'text-emerald-700' : 'text-slate-300'}`} />
                    {item.label}
                  </span>
                  <span className="shrink-0 text-[10px] font-extrabold text-cobalt">
                    {item.done ? `${item.weight}%` : `+${item.weight}%`}
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </FadeUp>

        {/* Visibility + Quick Actions */}
        <FadeUp delay={0.08} className="space-y-5 lg:col-span-5">
          <Card className="bg-ink p-6 text-cream-50">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-sticky">
                {data.profile.discoveryPaused ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                Profile Visibility
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${data.profile.discoveryPaused ? 'border-amber-300 text-amber-200' : 'border-mint text-mint'}`}>
                {data.profile.discoveryPaused ? 'PAUSED' : 'ACTIVE'}
              </span>
            </div>
            <h3 className="mt-2 font-display text-xl font-extrabold text-white">
              {data.profile.discoveryPaused
                ? 'Discovery is paused'
                : data.profile.visibility === 'PRIVATE'
                  ? 'Your profile is private'
                  : 'Your profile is discoverable'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {data.profile.visibility === 'COMPANIES_ONLY'
                ? 'Only verified employers can find your profile. Recruiters never see DeskShare bookings.'
                : data.profile.visibility === 'PRIVATE'
                  ? 'Hidden from search and recommendations until you switch visibility back.'
                  : 'Discoverable based on your privacy rules and blocked companies list.'}
            </p>
            <div className="mt-4 flex items-center justify-between gap-2 text-xs text-slate-400">
              <span>{data.profile.blockedCount} blocked companies</span>
              <Link to="/candidate/preferences">
                <Button variant="sticky" size="sm">Manage Visibility</Button>
              </Link>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-sm font-extrabold text-ink">Quick Actions</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {[
                { label: 'Upload Resume', to: '/candidate/resume', icon: Upload },
                { label: 'Preferences', to: '/candidate/preferences', icon: ShieldCheck },
                { label: `Invitations (${data.invitationCounts.pending})`, to: '/candidate/invitations', icon: Briefcase },
                { label: `Messages (${data.unreadMessagesCount})`, to: '/candidate/messages', icon: MessageSquare },
              ].map((a) => (
                <Link
                  key={a.to}
                  to={a.to}
                  className="flex items-center gap-2 rounded-xl border-2 border-ink/20 bg-cream-50 px-3 py-2 font-bold text-ink hover:border-ink hover:bg-sticky/40"
                >
                  <a.icon className="h-3.5 w-3.5 text-cobalt" />
                  <span className="truncate">{a.label}</span>
                </Link>
              ))}
            </div>
          </Card>
        </FadeUp>
      </div>

      {/* Real Profile Performance Metrics */}
      <FadeUp>
        <Card className="bg-cream-50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-ink">
                <BarChart3 className="h-5 w-5 text-cobalt" /> Profile Performance
              </h2>
              <p className="text-xs text-slate-600">
                Real recorded events only — zero fabricated views or trends.
              </p>
            </div>
            <div className="inline-flex rounded-full border-2 border-ink bg-white p-0.5 text-xs font-extrabold">
              {([7, 30, 90] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded-full px-3 py-1 transition-colors ${range === r ? 'bg-cobalt text-white' : 'text-ink hover:bg-cream-100'}`}
                >
                  {r}d
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Search Appearances', value: data.performance.searchAppearances },
              { label: 'Profile Openings', value: data.performance.profileOpenings },
              { label: 'Shortlist Adds', value: data.performance.shortlistAdds },
              { label: 'Invitations Received', value: data.performance.invitationsReceived },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl border-2 border-ink bg-white p-4">
                <p className="text-[11px] font-bold text-slate-500">{m.label}</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-cobalt">{m.value}</p>
              </div>
            ))}
          </div>

          {!data.performance.hasRecordedData && (
            <p className="mt-4 rounded-xl border border-ink/15 bg-white p-3 text-xs font-semibold text-slate-600">
              Your profile performance will appear here once verified employers begin discovering and
              opening your profile.
            </p>
          )}
        </Card>
      </FadeUp>

      {/* Invitations Overview + Recommendations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <FadeUp className="lg:col-span-7">
          <Card className="p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold text-ink">
                Interview Invitations ({data.invitationCounts.total})
              </h2>
              <Link to="/candidate/invitations" className="text-xs font-extrabold text-cobalt hover:underline">
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {data.invitations.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-ink/25 bg-cream-50 p-6 text-center text-xs text-slate-600">
                  No invitations yet. Complete your profile and skills so verified employers can
                  invite you directly.
                </div>
              ) : (
                data.invitations.map((inv) => (
                  <Link
                    key={inv.id}
                    to="/candidate/invitations"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-ink/20 bg-cream-50 p-3.5 text-xs transition-all hover:border-ink hover:bg-white"
                  >
                    <div>
                      <p className="font-display text-sm font-extrabold text-ink">
                        {inv.roleTitle} · {inv.company.name}
                      </p>
                      <p className="text-slate-600">
                        {inv.salaryRange} · {inv.interviewType}
                        {inv.scheduledAt ? ` · ${new Date(inv.scheduledAt).toLocaleDateString('en-IN')}` : ''}
                      </p>
                    </div>
                    <Badge className={inv.status === 'PENDING' ? 'bg-sticky text-ink' : 'bg-mint text-ink'}>
                      {inv.status.replace(/_/g, ' ')}
                    </Badge>
                  </Link>
                ))
              )}
            </div>
          </Card>
        </FadeUp>

        <FadeUp delay={0.08} className="lg:col-span-5">
          <Card className="p-6">
            <h2 className="font-display text-xl font-extrabold text-ink">
              Opportunities worth exploring
            </h2>
            <div className="mt-4 space-y-2.5">
              {data.recommendations.length === 0 ? (
                <p className="text-xs text-slate-600">Your profile looks complete! Check back for new events.</p>
              ) : (
                data.recommendations.map((rec) => (
                  <Link
                    key={rec.title}
                    to={rec.link}
                    className="block rounded-xl border-2 border-ink/20 bg-cream-50 p-3 text-xs transition-all hover:border-ink hover:bg-sticky/30"
                  >
                    <p className="flex items-center gap-1.5 font-extrabold text-ink">
                      <FileText className="h-3.5 w-3.5 text-cobalt" /> {rec.title}
                    </p>
                    <p className="mt-0.5 text-slate-600">{rec.reason}</p>
                  </Link>
                ))
              )}
            </div>
          </Card>
        </FadeUp>
      </div>
    </div>
  );
}
