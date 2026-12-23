import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, Calendar, Loader2, ShieldCheck, Users, Wallet } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/format';

interface CompanyDash {
  company: {
    id: string;
    name: string;
    industry: string;
    size: string;
    location: string;
    isVerified: boolean;
    workspaceCredits: number;
    membersCount: number;
    officesCount: number;
  };
  recruitment: {
    activeRoles: number;
    shortlisted: number;
    invitationsSent: number;
    upcomingInterviews: number;
    completedInterviews: number;
    pipelineCount: number;
  };
  deskshare: {
    officesCount: number;
    publishedOffices: number;
    totalDesks: number;
    availableDesks: number;
    activeBookings: number;
    paidRevenue: number;
    demoRevenue: number;
  };
  recentHiring: { id: string; title: string; subtitle: string; at: string }[];
  upcomingInterviews: { id: string; candidateName: string; roleTitle: string; scheduledAt: string | null; interviewType: string }[];
}

export function CompanyDashboardPage() {
  const [data, setData] = useState<CompanyDash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<CompanyDash>('/company/dashboard')
      .then((res) => setData(res))
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading company portal...
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-6 py-16">
        <Card className="p-8 text-center">
          <p className="font-bold text-red-700">{error || 'Unable to load company portal.'}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      {/* Executive Header */}
      <section className="rounded-3xl border-2 border-ink bg-ink p-6 text-cream-50 shadow-brutal sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sticky/60 bg-sticky px-3 py-0.5 text-[10px] font-extrabold uppercase text-ink">
                <Building2 className="h-3 w-3" /> Company Portal
              </span>
              {data.company.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-mint px-2.5 py-0.5 text-[10px] font-extrabold text-mint">
                  <ShieldCheck className="h-3 w-3" /> Verified Organisation
                </span>
              )}
            </div>
            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              {data.company.name}
            </h1>
            <p className="text-sm text-slate-300">
              One company. Every operation in view. · {data.company.industry} · {data.company.location} · {data.company.membersCount} member(s)
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link to="/recruiter/talent">
              <Button variant="sticky" size="sm">Discover Talent</Button>
            </Link>
            <Link to="/company/spaces">
              <Button variant="outline" size="sm" className="text-ink">Manage Unused Spaces <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Dual Marketplace KPI Split */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 bg-cream-50 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
              <Briefcase className="h-5 w-5 text-cobalt" /> Reverse Recruitment
            </h2>
            <Link to="/recruiter/dashboard" className="text-xs font-extrabold text-cobalt hover:underline">Open Recruiter →</Link>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Invitations', value: data.recruitment.invitationsSent },
              { label: 'Upcoming', value: data.recruitment.upcomingInterviews },
              { label: 'Pipeline', value: data.recruitment.pipelineCount },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border-2 border-ink bg-white p-3">
                <p className="font-display text-2xl font-extrabold text-ink">{k.value}</p>
                <p className="text-[10px] font-bold text-slate-500">{k.label}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4 bg-cream-50 p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
              <Wallet className="h-5 w-5 text-cobalt" /> DeskShare &amp; Office Capacity
            </h2>
            <Link to="/company/spaces" className="text-xs font-extrabold text-cobalt hover:underline">Manage Spaces →</Link>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: 'Offices', value: data.deskshare.officesCount },
              { label: 'Desks', value: `${data.deskshare.availableDesks}/${data.deskshare.totalDesks}` },
              { label: 'Credits', value: formatCurrency(data.company.workspaceCredits, 'INR') },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border-2 border-ink bg-white p-3">
                <p className="font-display text-lg font-extrabold text-cobalt">{k.value}</p>
                <p className="text-[10px] font-bold text-slate-500">{k.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Activity & Schedule */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-lg font-extrabold text-ink">Your Hiring Activity</h2>
          <div className="mt-3 space-y-2 text-xs">
            {data.recentHiring.length === 0 ? (
              <p className="text-slate-500">No hiring activity recorded yet.</p>
            ) : (
              data.recentHiring.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-cream-50 p-3">
                  <div>
                    <p className="font-bold text-ink">{item.title}</p>
                    <p className="text-slate-500">{item.subtitle}</p>
                  </div>
                  <span className="shrink-0 text-slate-500">{new Date(item.at).toLocaleDateString('en-IN')}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-ink">
              <Calendar className="h-5 w-5 text-cobalt" /> Upcoming Interviews
            </h2>
            <Link to="/recruiter/interviews" className="text-xs font-extrabold text-cobalt hover:underline">View all →</Link>
          </div>
          <div className="mt-3 space-y-2 text-xs">
            {data.upcomingInterviews.length === 0 ? (
              <p className="text-slate-500">No upcoming interviews scheduled.</p>
            ) : (
              data.upcomingInterviews.map((iv) => (
                <div key={iv.id} className="flex items-center justify-between rounded-xl border border-ink/15 bg-cream-50 p-3">
                  <div>
                    <p className="font-extrabold text-ink">{iv.candidateName}</p>
                    <p className="text-slate-600">{iv.roleTitle} · {iv.interviewType}</p>
                  </div>
                  <Badge className="bg-mint text-ink">
                    {iv.scheduledAt ? new Date(iv.scheduledAt).toLocaleDateString('en-IN') : 'TBD'}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Quick Company Actions */}
      <Card className="flex flex-wrap items-center justify-between gap-3 bg-sticky p-5">
        <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
          <Users className="h-4 w-4" /> Jump directly to company administration:
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/company/profile"><Button variant="outline" size="sm">Company Profile</Button></Link>
          <Link to="/company/team"><Button variant="outline" size="sm">Team &amp; Permissions</Button></Link>
          <Link to="/company/analytics"><Button variant="navy" size="sm">Business Analytics</Button></Link>
        </div>
      </Card>
    </div>
  );
}
