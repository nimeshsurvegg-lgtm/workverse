import { useEffect, useState } from 'react';
import { BarChart3, Download, RefreshCw, TrendingUp } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { AdminShell } from './AdminShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface OverviewData {
  kpis: Record<string, { value: number; changePct: number | null; description: string }>;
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
  activitySeries: Array<{ date: string; users: number; bookings: number; events: number }>;
}

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function downloadAdminCsv(type: 'audit' | 'users' | 'finance') {
  const token = localStorage.getItem('wv_token');
  const res = await fetch(`${API_BASE}/admin/reports/export/${type}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `workverse-${type}-report.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function AdminAnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [analytics, setAnalytics] = useState<Record<string, number>>({});
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const load = async (r = range) => {
    setLoading(true);
    try {
      const [aRes, oRes] = await Promise.all([
        apiRequest<{ analytics: Record<string, number> }>('/admin/analytics'),
        apiRequest<OverviewData>(`/admin/dashboard/overview?range=${r}`),
      ]);
      setAnalytics(aRes.analytics || {});
      setOverview(oRes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(range);
  }, [range]);

  const handleExport = async (type: 'audit' | 'users' | 'finance') => {
    setExportMsg(null);
    try {
      await downloadAdminCsv(type);
      setExportMsg(`Downloaded ${type.toUpperCase()} CSV report.`);
    } catch {
      setExportMsg(`Failed to download ${type} CSV report.`);
    }
  };

  const fmtInr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const labelize = (k: string) =>
    k
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (c) => c.toUpperCase());

  return (
    <AdminShell
      screenNumber="53B"
      title="Platform Analytics & Reports"
      subtitle="Full cross-marketplace metrics covering Reverse Recruitment, DeskShare, Integrated Ecosystem, live vs DEMO revenue, and CSV exports."
      actions={
        <>
          <div className="flex flex-wrap gap-1 rounded-xl border-2 border-navy-900 bg-white p-1">
            {['today', '7d', '30d', '90d', 'month'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${
                  range === r ? 'bg-navy-900 text-white' : 'text-navy-900 hover:bg-cream-100'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => load(range)}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        </>
      }
    >
      {exportMsg && (
        <div className="mb-4 rounded-xl border-2 border-cobalt bg-blue-50 px-4 py-2.5 text-xs font-bold text-navy-900">
          {exportMsg}
        </div>
      )}

      {/* Downloadable Reports Strip */}
      <Card className="mb-6 border-2 border-navy-900 bg-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-navy-900">Downloadable Reports (CSV)</h2>
            <p className="text-xs text-slate-500">All exports are logged in the tamper-evident audit trail.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="navy" onClick={() => handleExport('users')}>
              <Download className="h-3.5 w-3.5" /> Users Report
            </Button>
            <Button size="sm" variant="navy" onClick={() => handleExport('finance')}>
              <Download className="h-3.5 w-3.5" /> Finance Report
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleExport('audit')}>
              <Download className="h-3.5 w-3.5" /> Audit Log CSV
            </Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="border-2 border-navy-900 bg-white p-8 text-center text-sm text-slate-500">
          Loading platform analytics...
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Summary Counters */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(analytics).map(([k, v]) => (
              <Card key={k} className="border-2 border-navy-900 bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {labelize(k)}
                </p>
                <p className="mt-1.5 font-display text-2xl font-extrabold text-navy-900">
                  {k.toLowerCase().includes('revenue') ? fmtInr(v) : Number(v).toLocaleString('en-IN')}
                </p>
              </Card>
            ))}
          </div>

          {/* Marketplace Breakdown */}
          {overview && (
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="border-2 border-navy-900 bg-white p-5">
                <div className="mb-3 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-cobalt" />
                  <h3 className="font-display text-base font-bold text-navy-900">Reverse Recruitment</h3>
                </div>
                <dl className="space-y-2 text-xs">
                  {Object.entries(overview.marketplaces.recruitment).map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-slate-100 pb-1.5">
                      <dt className="text-slate-600">{labelize(k)}</dt>
                      <dd className="font-extrabold text-navy-900">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Card>

              <Card className="border-2 border-navy-900 bg-white p-5">
                <div className="mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-700" />
                  <h3 className="font-display text-base font-bold text-navy-900">DeskShare Marketplace</h3>
                </div>
                <dl className="space-y-2 text-xs">
                  {Object.entries(overview.marketplaces.deskshare).map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-slate-100 pb-1.5">
                      <dt className="text-slate-600">{labelize(k)}</dt>
                      <dd className="font-extrabold text-navy-900">
                        {k === 'cancellationRate'
                          ? `${v}%`
                          : k === 'grossBookingValue'
                            ? fmtInr(v)
                            : v}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>

              <Card className="border-2 border-navy-900 bg-white p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-navy-900">Financial Summary</h3>
                  <Badge variant="outline">{overview.finance.commissionPercent}% fee</Badge>
                </div>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <dt className="text-slate-600">Gross Payment Volume</dt>
                    <dd className="font-extrabold text-navy-900">{fmtInr(overview.finance.grossPaymentVolume)}</dd>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <dt className="text-slate-600">Live Collected Payments</dt>
                    <dd className="font-extrabold text-emerald-700">{fmtInr(overview.finance.collectedPayments)}</dd>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <dt className="text-slate-600">DEMO Mode Volume</dt>
                    <dd className="font-extrabold text-amber-700">{fmtInr(overview.finance.demoPaymentVolume)}</dd>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <dt className="text-slate-600">Live Platform Commission</dt>
                    <dd className="font-extrabold text-navy-900">{fmtInr(overview.finance.platformCommissionLive)}</dd>
                  </div>
                  <div className="flex justify-between border-b border-slate-100 pb-1.5">
                    <dt className="text-slate-600">Refunded ({overview.finance.refundCount})</dt>
                    <dd className="font-extrabold text-red-700">{fmtInr(overview.finance.totalRefunded)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Provider Payable</dt>
                    <dd className="font-extrabold text-navy-900">{fmtInr(overview.finance.providerPayable)}</dd>
                  </div>
                </dl>
              </Card>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
