import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AnimatedCounter } from '@/components/CoolEffects';

interface KpiItem {
  value: number;
  changePct: number | null;
  description: string;
}

interface OverviewResponse {
  range: string;
  refreshedAt: string;
  kpis: Record<string, KpiItem>;
  activitySeries: Array<{ date: string; users: number; bookings: number; events: number }>;
  marketplaces: {
    recruitment: Record<string, number>;
    deskshare: Record<string, number>;
    ecosystem: Record<string, number>;
  };
  finance: {
    grossPaymentVolume: number;
    collectedPayments: number;
    demoPaymentVolume: number;
    pendingPayments: number;
    totalRefunded: number;
    refundCount: number;
    platformCommissionLive: number;
    platformCommissionDemoEstimate: number;
    providerPayable: number;
    failedPaymentsCount: number;
    commissionPercent: number;
  };
  queues: Array<{
    id: string;
    category: string;
    title: string;
    subtitle: string;
    status: string;
    priority: string;
    createdAt: string;
    link: string;
  }>;
  alerts: Array<{ severity: 'INFO' | 'WARNING' | 'HIGH'; message: string; link: string }>;
}

const KPI_LABELS: Record<string, { label: string; currency?: boolean }> = {
  totalUsers: { label: 'Total Users' },
  activeCandidates: { label: 'Active Candidates' },
  activeRecruiters: { label: 'Active Recruiters' },
  verifiedCompanies: { label: 'Verified Companies' },
  verifiedProviders: { label: 'Verified Providers' },
  publishedWorkspaces: { label: 'Published Workspaces' },
  totalBookings: { label: 'Total Bookings' },
  completedBookings: { label: 'Completed Bookings' },
  grossPaymentVolume: { label: 'Gross Payment Volume', currency: true },
  platformRevenue: { label: 'Live Platform Revenue', currency: true },
  pendingVerifications: { label: 'Pending Verifications' },
  openComplaints: { label: 'Open Complaints' },
};

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
  { key: 'month', label: 'This Month' },
];

export function AdminOverviewPage() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (r = range) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<OverviewResponse>(`/admin/dashboard/overview?range=${r}`);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(range);
  }, [range]);

  const maxActivity = Math.max(
    1,
    ...(data?.activitySeries.map((pt) => Math.max(pt.users, pt.bookings, pt.events)) || [1])
  );

  return (
    <AdminShell
      screenNumber="53"
      title="Platform Overview"
      subtitle="Monitor platform activity, marketplace operations, financial performance and outstanding administrative tasks."
      actions={
        <>
          <div className="flex flex-wrap gap-1 rounded-xl border-2 border-navy-900 bg-white p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  range === r.key
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:bg-cream-100'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => load(range)}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border-2 border-red-600 bg-red-50 p-4 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Alerts */}
      {data && data.alerts.length > 0 && (
        <div className="mb-6 grid gap-3 md:grid-cols-2">
          {data.alerts.map((al, i) => (
            <Link
              key={i}
              to={al.link}
              className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3 text-xs font-semibold transition-transform hover:-translate-y-0.5 ${
                al.severity === 'HIGH'
                  ? 'border-red-700 bg-red-50 text-red-900'
                  : al.severity === 'WARNING'
                  ? 'border-amber-600 bg-amber-50 text-amber-900'
                  : 'border-cobalt-700 bg-blue-50 text-navy-900'
              }`}
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {al.message}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          ))}
        </div>
      )}

      {/* 12 Global KPIs */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading && !data
          ? Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} className="h-28 animate-pulse bg-cream-100 p-4" />
            ))
          : data &&
            Object.entries(KPI_LABELS).map(([key, meta]) => {
              const item = data.kpis[key];
              if (!item) return null;
              return (
                <Card key={key} className="border-2 border-navy-900 bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {meta.label}
                    </p>
                    {item.changePct !== null && (
                      <Badge variant={item.changePct >= 0 ? 'success' : 'warning'}>
                        {item.changePct >= 0 ? '+' : ''}
                        {item.changePct}%
                      </Badge>
                    )}
                  </div>
                  <p className="mt-2 font-display text-2xl font-extrabold text-navy-900">
                    <AnimatedCounter
                      value={item.value}
                      prefix={meta.currency ? '₹' : ''}
                    />
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">{item.description}</p>
                </Card>
              );
            })}
      </div>

      {/* Activity Chart + Finance Breakdown */}
      {data && (
        <div className="mb-8 grid gap-6 lg:grid-cols-3">
          <Card className="border-2 border-navy-900 bg-white p-5 lg:col-span-2">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
                  <TrendingUp className="h-4 w-4 text-cobalt-600" />
                  Platform Activity ({data.range})
                </h2>
                <p className="text-xs text-slate-500">
                  Database-backed registrations, bookings, and event RSVPs.
                </p>
              </div>
              <div className="flex gap-3 text-[11px] font-semibold">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#1D4ED8]" /> Users
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#FFD43B]" /> Bookings
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#2DD4BF]" /> Events
                </span>
              </div>
            </div>

            {data.activitySeries.length === 0 ? (
              <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                No activity recorded in the selected date window.
              </div>
            ) : (
              <div className="flex h-48 items-end gap-2 overflow-x-auto pt-4">
                {data.activitySeries.map((pt) => (
                  <div key={pt.date} className="flex min-w-[36px] flex-1 flex-col items-center gap-1">
                    <div className="flex h-36 w-full items-end justify-center gap-1">
                      <div
                        title={`${pt.date}: ${pt.users} users`}
                        style={{ height: `${pt.users > 0 ? Math.max(Math.round((pt.users / maxActivity) * 136), 10) : 0}px` }}
                        className="w-3 rounded-t border border-navy-900/20 bg-[#1D4ED8]"
                      />
                      <div
                        title={`${pt.date}: ${pt.bookings} bookings`}
                        style={{ height: `${pt.bookings > 0 ? Math.max(Math.round((pt.bookings / maxActivity) * 136), 10) : 0}px` }}
                        className="w-3 rounded-t border border-navy-900/20 bg-[#FFD43B]"
                      />
                      <div
                        title={`${pt.date}: ${pt.events} event RSVPs`}
                        style={{ height: `${pt.events > 0 ? Math.max(Math.round((pt.events / maxActivity) * 136), 10) : 0}px` }}
                        className="w-3 rounded-t border border-navy-900/20 bg-[#2DD4BF]"
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-500">
                      {pt.date.slice(5)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="border-2 border-navy-900 bg-white p-5">
            <h2 className="font-display text-lg font-bold text-navy-900">Financial Snapshot</h2>
            <p className="text-xs text-slate-500">
              Separates collected live payments from DEMO transactions.
            </p>
            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ['Gross Payment Volume', data.finance.grossPaymentVolume],
                ['Live Collected (PAID)', data.finance.collectedPayments],
                ['Demo Mode Volume (DEMO)', data.finance.demoPaymentVolume],
                ['Pending Payments', data.finance.pendingPayments],
                ['Refunded Amount', data.finance.totalRefunded],
                [`Live Commission (${data.finance.commissionPercent}%)`, data.finance.platformCommissionLive],
                ['Provider Payable (Live)', data.finance.providerPayable],
              ].map(([label, val]) => (
                <div
                  key={label as string}
                  className="flex items-center justify-between border-b border-slate-100 pb-2"
                >
                  <span className="text-slate-600">{label}</span>
                  <span className="font-bold text-navy-900">
                    ₹{Number(val).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
            <Link
              to="/admin/finance"
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-cobalt-600 hover:underline"
            >
              Open Financial Operations <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </div>
      )}

      {/* Marketplace Split + Pending Queues */}
      {data && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-2 border-navy-900 bg-cream-50 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
              <Briefcase className="h-4 w-4 text-cobalt-600" />
              Reverse Recruitment
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              {[
                ['Candidate Profiles', data.marketplaces.recruitment.candidateProfiles],
                ['Active Recruiters', data.marketplaces.recruitment.activeRecruiters],
                ['Verified Companies', data.marketplaces.recruitment.verifiedCompanies],
                ['Shortlists', data.marketplaces.recruitment.shortlists],
                ['Interview Invitations', data.marketplaces.recruitment.interviewInvitations],
                ['Completed Interviews', data.marketplaces.recruitment.completedInterviews],
              ].map(([lbl, val]) => (
                <div key={lbl as string} className="rounded-xl border border-navy-900/15 bg-white p-3">
                  <p className="text-slate-500">{lbl}</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-navy-900">{val}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-2 border-navy-900 bg-cream-50 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
              <Building2 className="h-4 w-4 text-cobalt-600" />
              DeskShare & Ecosystem
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              {[
                ['Published Workspaces', data.marketplaces.deskshare.publishedWorkspaces],
                ['Total Desks', data.marketplaces.deskshare.totalDesks],
                ['Total Bookings', data.marketplaces.deskshare.totalBookings],
                ['Cancellation Rate', `${data.marketplaces.deskshare.cancellationRate}%`],
                ['Ecosystem Events', data.marketplaces.ecosystem.eventsTotal],
                ['Event RSVPs', data.marketplaces.ecosystem.eventRegistrations],
              ].map(([lbl, val]) => (
                <div key={lbl as string} className="rounded-xl border border-navy-900/15 bg-white p-3">
                  <p className="text-slate-500">{lbl}</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-navy-900">{val}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-2 border-navy-900 bg-white p-5 lg:col-span-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-900">
                Pending Operational Queue ({data.queues.length})
              </h2>
              <span className="text-[11px] text-slate-500">
                Refreshed {new Date(data.refreshedAt).toLocaleTimeString('en-IN')}
              </span>
            </div>
            {data.queues.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                All queues are clear. No pending verifications or open reports right now.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.queues.map((q) => (
                  <div key={`${q.category}-${q.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={q.priority === 'HIGH' ? 'destructive' : 'warning'}>
                          {q.priority}
                        </Badge>
                        <span className="font-bold text-navy-900">{q.title}</span>
                        <span className="text-slate-400">{q.category.replace(/_/g, ' ')}</span>
                      </div>
                      <p className="mt-0.5 text-slate-600">{q.subtitle}</p>
                    </div>
                    <Link to={q.link}>
                      <Button size="sm" variant="outline">
                        Review <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
