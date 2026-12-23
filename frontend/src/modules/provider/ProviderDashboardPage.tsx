import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Building2, CheckCircle2, Loader2, Plus, QrCode, Star } from 'lucide-react';
import { apiRequest } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/utils/format';

interface DashPayload {
  metrics: {
    totalWorkspaces: number;
    publishedListings: number;
    pendingApprovals: number;
    todaysBookings: number;
    upcomingBookings: number;
    occupancyPct: number;
    totalDesks: number;
    bookableDesks: number;
    maintenanceDesks: number;
    paidRevenue: number;
    demoRevenue: number;
    pendingPayments: number;
    cancellations: number;
    refundAmount: number;
  };
  operations: {
    id: string;
    bookingRef: string | null;
    customerName: string;
    workspaceName: string;
    deskLabel: string;
    floorName: string;
    bookingDate: string;
    startTime: string;
    endTime: string;
    status: string;
    paymentStatus: string;
    totalPrice: number;
  }[];
  alerts: { severity: string; title: string; link: string }[];
  recentReviews: { id: string; rating: number; comment: string; workspaceName: string; authorName: string }[];
}

export function ProviderDashboardPage() {
  const [data, setData] = useState<DashPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<DashPayload>('/provider/dashboard')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-16 text-sm font-bold text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading provider operations...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-3xl border-2 border-ink bg-ink p-6 text-cream-50 shadow-brutal sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sticky/60 bg-sticky px-3 py-0.5 text-[10px] font-extrabold uppercase text-ink">
              <Building2 className="h-3 w-3" /> Provider Portal
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Your workspace operations, at a glance.
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Monitor bookings, floor occupancy, check-ins, and separated paid vs. demo revenue.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/provider/check-in">
              <Button variant="sticky" size="sm"><QrCode className="h-4 w-4" /> Verify Entry</Button>
            </Link>
            <Link to="/provider/listings/new">
              <Button variant="outline" size="sm" className="text-ink"><Plus className="h-4 w-4" /> Add Workspace</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Workspaces', value: data.metrics.totalWorkspaces },
          { label: 'Published Listings', value: data.metrics.publishedListings },
          { label: 'Bookable Desks', value: `${data.metrics.bookableDesks}/${data.metrics.totalDesks}` },
          { label: 'Occupancy', value: `${data.metrics.occupancyPct}%` },
          { label: 'Upcoming Bookings', value: data.metrics.upcomingBookings },
          { label: 'Captured Paid (INR)', value: formatCurrency(data.metrics.paidRevenue, 'INR') },
          { label: 'Simulated DEMO (INR)', value: formatCurrency(data.metrics.demoRevenue, 'INR') },
          { label: 'Cancellations', value: data.metrics.cancellations },
        ].map((k) => (
          <Card key={k.label} className="bg-cream-50 p-4">
            <p className="text-[11px] font-bold text-slate-500">{k.label}</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-ink">{k.value}</p>
          </Card>
        ))}
      </div>

      {/* Operational Alerts */}
      {data.alerts.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {data.alerts.map((a) => (
            <Link
              key={a.title}
              to={a.link}
              className="flex items-center gap-2.5 rounded-2xl border-2 border-ink bg-sticky/70 p-3.5 text-xs font-extrabold text-ink hover:bg-sticky"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" /> {a.title}
            </Link>
          ))}
        </div>
      )}

      {/* Operations Table */}
      <Card className="overflow-x-auto p-0">
        <div className="flex items-center justify-between border-b-2 border-ink bg-cream-100 px-5 py-3">
          <h2 className="font-display text-base font-extrabold text-ink">Recent Workspace Bookings</h2>
          <Link to="/provider/bookings" className="text-xs font-extrabold text-cobalt hover:underline">Manage all →</Link>
        </div>
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-ink/20 bg-white font-display font-extrabold">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Space / Desk</th>
              <th className="px-4 py-3">Slot</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 bg-white">
            {data.operations.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">No bookings recorded yet.</td></tr>
            ) : (
              data.operations.map((op) => (
                <tr key={op.id}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-600">{op.bookingRef || op.id.slice(0, 8)}</td>
                  <td className="px-4 py-3 font-bold text-ink">{op.customerName}</td>
                  <td className="px-4 py-3">{op.workspaceName} · <strong>{op.deskLabel}</strong></td>
                  <td className="px-4 py-3">{new Date(op.bookingDate).toLocaleDateString('en-IN')} · {op.startTime}–{op.endTime}</td>
                  <td className="px-4 py-3"><Badge variant="cobalt">{op.paymentStatus}</Badge></td>
                  <td className="px-4 py-3"><Badge className="bg-sticky text-ink">{op.status}</Badge></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {/* Recent Reviews */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">Recent Verified Reviews</h2>
          <Link to="/provider/analytics" className="text-xs font-extrabold text-cobalt hover:underline">Analytics &amp; Reviews →</Link>
        </div>
        <div className="mt-3 space-y-2.5 text-xs">
          {data.recentReviews.length === 0 ? (
            <p className="text-slate-500">No customer reviews yet.</p>
          ) : (
            data.recentReviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-ink/20 bg-cream-50 p-3">
                <p className="flex items-center gap-1.5 font-extrabold text-ink">
                  <Star className="h-3.5 w-3.5 text-amber-500" /> {r.rating}/5 · {r.workspaceName} — {r.authorName}
                </p>
                <p className="mt-0.5 text-slate-600">{r.comment}</p>
              </div>
            ))
          )}
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Revenue is separated into genuine Paid vs. simulated DEMO records.
        </p>
      </Card>
    </div>
  );
}
